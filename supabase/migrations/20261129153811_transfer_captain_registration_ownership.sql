create or replace function public.transfer_team_captain(p_team_id uuid,p_new_captain_user_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.teams where id=p_team_id and owner_user_id=v_uid for update) then raise exception 'Captain access required'; end if;
 if p_new_captain_user_id=v_uid then raise exception 'Already captain'; end if;
 if not exists(select 1 from public.team_members where team_id=p_team_id and user_id=p_new_captain_user_id and status='accepted') then raise exception 'New captain must be an accepted member'; end if;
 update public.teams set owner_user_id=p_new_captain_user_id where id=p_team_id and owner_user_id=v_uid;
 update public.registrations set captain_user_id=p_new_captain_user_id where team_id=p_team_id and status in ('pending','confirmed','waitlisted');
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(v_uid,'team.captain_transferred','team',p_team_id::text,jsonb_build_object('new_captain_user_id',p_new_captain_user_id));
end $$;