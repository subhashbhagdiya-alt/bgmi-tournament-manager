-- Enforce minimum confirmed registrations before an admin starts a lobby; synchronize capacity status.
create or replace function public.sync_tournament_capacity_status()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_tournament_id uuid; v_total integer; v_max integer; v_status public.tournament_status;
begin
 if tg_op='DELETE' then v_tournament_id:=old.tournament_id; else v_tournament_id:=new.tournament_id; end if;
 select max_teams,status into v_max,v_status from public.tournaments where id=v_tournament_id for update;
 if not found then return null; end if;
 select count(*) into v_total from public.registrations where tournament_id=v_tournament_id and status in ('pending','confirmed','waitlisted');
 if v_status='open' and v_total>=v_max then update public.tournaments set status='full',updated_at=now() where id=v_tournament_id;
 elsif v_status='full' and v_total<v_max then update public.tournaments set status='open',updated_at=now() where id=v_tournament_id;
 end if;
 return null;
end $$;
drop trigger if exists registrations_capacity_status on public.registrations;
create trigger registrations_capacity_status after insert or update of status or delete on public.registrations for each row execute function public.sync_tournament_capacity_status();

create or replace function public.admin_set_tournament_status(p_tournament_id uuid,p_status public.tournament_status)
returns void language plpgsql security definer set search_path='' as $$
declare v_old public.tournament_status; v_confirmed integer; v_min integer;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 select status,min_teams into v_old,v_min from public.tournaments where id=p_tournament_id for update; if not found then raise exception 'Tournament not found'; end if;
 if p_status='open' and v_old not in ('draft','open','full','locked') then raise exception 'Cannot reopen'; end if;
 if p_status='live' and v_old not in ('open','full','locked') then raise exception 'Tournament must be open/full/locked first'; end if;
 if p_status='live' then
  select count(*) into v_confirmed from public.registrations where tournament_id=p_tournament_id and status='confirmed';
  if v_confirmed<v_min then raise exception 'Minimum confirmed registrations not reached'; end if;
  if exists(select 1 from public.registrations where tournament_id=p_tournament_id and status='pending') then raise exception 'Pending payment registrations must be resolved before starting'; end if;
 end if;
 if p_status='completed' and v_old<>'live' then raise exception 'Only live tournaments can complete'; end if;
 if p_status='cancelled' and v_old in ('completed','cancelled') then raise exception 'Tournament finalized'; end if;
 update public.tournaments set status=p_status,updated_at=now() where id=p_tournament_id;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'tournament.status_changed','tournament',p_tournament_id::text,jsonb_build_object('from',v_old,'to',p_status));
end $$;