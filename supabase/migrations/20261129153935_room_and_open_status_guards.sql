create or replace function public.admin_set_tournament_status(p_tournament_id uuid,p_status public.tournament_status)
returns void language plpgsql security definer set search_path='' as $$
declare v_old public.tournament_status; v_confirmed integer; v_active integer; v_min integer; v_max integer; v_target public.tournament_status;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 select status,min_teams,max_teams into v_old,v_min,v_max from public.tournaments where id=p_tournament_id for update; if not found then raise exception 'Tournament not found'; end if;
 if p_status='open' and v_old not in ('draft','open','full','locked') then raise exception 'Cannot reopen from this status'; end if;
 if p_status='locked' and v_old not in ('open','full') then raise exception 'Only open/full tournaments can lock registration'; end if;
 if p_status='live' and v_old not in ('open','full','locked') then raise exception 'Tournament must be open/full/locked first'; end if;
 if p_status='live' then select count(*) into v_confirmed from public.registrations where tournament_id=p_tournament_id and status='confirmed'; if v_confirmed<v_min then raise exception 'Minimum confirmed registrations not reached'; end if; if exists(select 1 from public.registrations where tournament_id=p_tournament_id and status='pending') then raise exception 'Pending payment registrations must be resolved before starting'; end if; end if;
 if p_status='completed' and v_old<>'live' then raise exception 'Only live tournaments can complete'; end if;
 if p_status='cancelled' and v_old in ('completed','cancelled') then raise exception 'Tournament finalized'; end if;
 if p_status not in ('open','locked','live','completed','cancelled') then raise exception 'Unsupported admin transition'; end if;
 v_target:=p_status;
 if p_status='open' then select count(*) into v_active from public.registrations where tournament_id=p_tournament_id and status in ('pending','confirmed','waitlisted'); if v_active>=v_max then v_target:='full'; end if; end if;
 update public.tournaments set status=v_target,updated_at=now() where id=p_tournament_id;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'tournament.status_changed','tournament',p_tournament_id::text,jsonb_build_object('from',v_old,'requested',p_status,'to',v_target));
end $$;
create or replace function public.admin_set_room_credentials(p_tournament_id uuid,p_room_id text,p_password text)
returns void language plpgsql security definer set search_path='' as $$
declare v_start timestamptz; v_status public.tournament_status;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if length(trim(p_room_id)) not between 1 and 64 or length(p_password) not between 1 and 64 then raise exception 'Room ID/password length invalid'; end if;
 select starts_at,status into v_start,v_status from public.tournaments where id=p_tournament_id for update; if not found then raise exception 'Tournament not found'; end if;
 if v_status in ('completed','cancelled') then raise exception 'Cannot update room for finalized tournament'; end if;
 insert into public.tournament_room_credentials(tournament_id,room_id,room_password,reveal_at,updated_at) values(p_tournament_id,trim(p_room_id),p_password,coalesce(v_start,now()+interval '1 hour')-interval '5 minutes',now()) on conflict(tournament_id) do update set room_id=excluded.room_id,room_password=excluded.room_password,reveal_at=excluded.reveal_at,updated_at=now();
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'room_credentials.updated','tournament',p_tournament_id::text,jsonb_build_object('reveal_at',coalesce(v_start,now()+interval '1 hour')-interval '5 minutes'));
end $$;