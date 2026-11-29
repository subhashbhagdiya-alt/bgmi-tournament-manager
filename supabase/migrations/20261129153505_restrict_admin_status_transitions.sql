create or replace function public.admin_set_tournament_status(p_tournament_id uuid,p_status public.tournament_status)
returns void language plpgsql security definer set search_path='' as $$
declare v_old public.tournament_status; v_confirmed integer; v_min integer;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 select status,min_teams into v_old,v_min from public.tournaments where id=p_tournament_id for update; if not found then raise exception 'Tournament not found'; end if;
 if p_status='open' and v_old not in ('draft','open','full','locked') then raise exception 'Cannot reopen from this status'; end if;
 if p_status='locked' and v_old not in ('open','full') then raise exception 'Only open/full tournaments can lock registration'; end if;
 if p_status='live' and v_old not in ('open','full','locked') then raise exception 'Tournament must be open/full/locked first'; end if;
 if p_status='live' then select count(*) into v_confirmed from public.registrations where tournament_id=p_tournament_id and status='confirmed'; if v_confirmed<v_min then raise exception 'Minimum confirmed registrations not reached'; end if; if exists(select 1 from public.registrations where tournament_id=p_tournament_id and status='pending') then raise exception 'Pending payment registrations must be resolved before starting'; end if; end if;
 if p_status='completed' and v_old<>'live' then raise exception 'Only live tournaments can complete'; end if;
 if p_status='cancelled' and v_old in ('completed','cancelled') then raise exception 'Tournament finalized'; end if;
 if p_status not in ('open','locked','live','completed','cancelled') then raise exception 'Unsupported admin transition'; end if;
 update public.tournaments set status=p_status,updated_at=now() where id=p_tournament_id;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'tournament.status_changed','tournament',p_tournament_id::text,jsonb_build_object('from',v_old,'to',p_status));
end $$;