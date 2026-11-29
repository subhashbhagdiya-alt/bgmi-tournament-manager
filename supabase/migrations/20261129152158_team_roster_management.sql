create or replace function public.leave_team(p_team_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_owner uuid;
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 select owner_user_id into v_owner from public.teams where id=p_team_id for update; if not found then raise exception 'Team not found'; end if;
 if v_owner=v_uid then raise exception 'Captain must transfer captaincy before leaving'; end if;
 if exists(select 1 from public.registrations where team_id=p_team_id and status in ('pending','confirmed','waitlisted')) then raise exception 'Team has an active tournament entry; roster cannot change'; end if;
 update public.team_members set status='removed',joined_at=null where team_id=p_team_id and user_id=v_uid and status='accepted';
 if not found then raise exception 'Active team membership not found'; end if;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(v_uid,'team.member_left','team',p_team_id::text,'{}');
end $$;
revoke all on function public.leave_team(uuid) from public,anon; grant execute on function public.leave_team(uuid) to authenticated;
create or replace function public.captain_remove_team_member(p_team_id uuid,p_user_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.teams where id=p_team_id and owner_user_id=v_uid for update) then raise exception 'Captain access required'; end if;
 if p_user_id=v_uid then raise exception 'Captain cannot remove self; transfer captaincy first'; end if;
 if exists(select 1 from public.registrations where team_id=p_team_id and status in ('pending','confirmed','waitlisted')) then raise exception 'Team has an active tournament entry; roster cannot change'; end if;
 update public.team_members set status='removed',joined_at=null where team_id=p_team_id and user_id=p_user_id and status='accepted';
 if not found then raise exception 'Member not found'; end if;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(v_uid,'team.member_removed','team',p_team_id::text,jsonb_build_object('member_user_id',p_user_id));
end $$;
revoke all on function public.captain_remove_team_member(uuid,uuid) from public,anon; grant execute on function public.captain_remove_team_member(uuid,uuid) to authenticated;
create or replace function public.transfer_team_captain(p_team_id uuid,p_new_captain_user_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 if not exists(select 1 from public.teams where id=p_team_id and owner_user_id=v_uid for update) then raise exception 'Captain access required'; end if;
 if p_new_captain_user_id=v_uid then raise exception 'Already captain'; end if;
 if not exists(select 1 from public.team_members where team_id=p_team_id and user_id=p_new_captain_user_id and status='accepted') then raise exception 'New captain must be an accepted member'; end if;
 update public.teams set owner_user_id=p_new_captain_user_id where id=p_team_id and owner_user_id=v_uid;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(v_uid,'team.captain_transferred','team',p_team_id::text,jsonb_build_object('new_captain_user_id',p_new_captain_user_id));
end $$;
revoke all on function public.transfer_team_captain(uuid,uuid) from public,anon; grant execute on function public.transfer_team_captain(uuid,uuid) to authenticated;