-- Team management RPCs. Clients may read permitted rows but cannot mutate team membership directly.
revoke insert, update, delete on table public.teams from anon, authenticated;
revoke insert, update, delete on table public.team_members from anon, authenticated;
drop policy if exists "Owners can delete their teams" on public.teams;
drop policy if exists "Owners can update their teams" on public.teams;
drop policy if exists "Users can create teams as owner" on public.teams;
revoke update on table public.profiles from authenticated;
grant update (display_name, bgmi_id, avatar_url, updated_at) on table public.profiles to authenticated;
create or replace function public.create_team(p_name text, p_mode public.tournament_mode)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid := auth.uid(); v_team_id uuid; v_invite_code text;
begin
 if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
 if p_mode is null or p_mode not in ('duo'::public.tournament_mode,'squad'::public.tournament_mode,'tdm'::public.tournament_mode) then raise exception 'Teams can only be created for Duo, Squad or TDM'; end if;
 if p_name is null or char_length(btrim(p_name)) not between 2 and 32 then raise exception 'Team name must be 2 to 32 characters'; end if;
 if not exists(select 1 from public.player_game_profiles pg where pg.user_id=v_user_id and pg.game='BGMI') then raise exception 'Save your BGMI Gaming UID and name before creating a team'; end if;
 if exists(select 1 from public.team_members tm join public.teams t on t.id=tm.team_id where tm.user_id=v_user_id and tm.status='accepted'::public.team_member_status and t.mode=p_mode) then raise exception 'You already belong to an active team in this mode'; end if;
 v_invite_code:=encode(extensions.gen_random_bytes(24),'hex');
 insert into public.teams(owner_user_id,name,mode,invite_code_hash) values(v_user_id,btrim(p_name),p_mode,encode(extensions.digest(v_invite_code,'sha256'),'hex')) returning id into v_team_id;
 insert into public.team_members(team_id,user_id,status,joined_at) values(v_team_id,v_user_id,'accepted'::public.team_member_status,now());
 return jsonb_build_object('team_id',v_team_id,'invite_code',v_invite_code);
end; $$;
create or replace function public.join_team_by_code(p_invite_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid:=auth.uid(); v_team public.teams%rowtype; v_capacity integer; v_count integer;
begin
 if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if p_invite_code is null or p_invite_code !~ '^[0-9a-f]{48}$' then raise exception 'Invalid invite code'; end if;
 if not exists(select 1 from public.player_game_profiles pg where pg.user_id=v_user_id and pg.game='BGMI') then raise exception 'Save your BGMI Gaming UID and name before joining a team'; end if;
 select * into v_team from public.teams t where t.invite_code_hash=encode(extensions.digest(p_invite_code,'sha256'),'hex') for update;
 if not found then raise exception 'Invalid or expired invite code'; end if;
 if exists(select 1 from public.team_members tm where tm.team_id=v_team.id and tm.user_id=v_user_id and tm.status='accepted'::public.team_member_status) then return jsonb_build_object('team_id',v_team.id,'joined',true,'already_member',true); end if;
 if exists(select 1 from public.team_members tm join public.teams t on t.id=tm.team_id where tm.user_id=v_user_id and tm.status='accepted'::public.team_member_status and t.mode=v_team.mode) then raise exception 'You already belong to an active team in this mode'; end if;
 v_capacity:=case v_team.mode when 'duo'::public.tournament_mode then 2 when 'squad'::public.tournament_mode then 4 when 'tdm'::public.tournament_mode then 8 else 1 end;
 select count(*) into v_count from public.team_members tm where tm.team_id=v_team.id and tm.status='accepted'::public.team_member_status;
 if v_count>=v_capacity then raise exception 'This team is already full'; end if;
 insert into public.team_members(team_id,user_id,status,joined_at) values(v_team.id,v_user_id,'accepted'::public.team_member_status,now())
 on conflict(team_id,user_id) do update set status='accepted'::public.team_member_status,joined_at=now();
 return jsonb_build_object('team_id',v_team.id,'joined',true,'already_member',false);
end; $$;
create or replace function public.get_my_teams()
returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(team_row.data order by team_row.created_at desc),'[]'::jsonb)
 from (select t.created_at,jsonb_build_object('id',t.id,'name',t.name,'mode',t.mode,'is_captain',(t.owner_user_id=auth.uid()),
 'members',(select coalesce(jsonb_agg(jsonb_build_object('user_id',tm.user_id,'display_name',coalesce(p.display_name,'Player'),'gaming_name',pg.gaming_name) order by tm.joined_at nulls last,tm.created_at),'[]'::jsonb)
 from public.team_members tm left join public.profiles p on p.user_id=tm.user_id left join public.player_game_profiles pg on pg.user_id=tm.user_id
 where tm.team_id=t.id and tm.status='accepted'::public.team_member_status)) as data
 from public.teams t where exists(select 1 from public.team_members tm where tm.team_id=t.id and tm.user_id=auth.uid() and tm.status='accepted'::public.team_member_status)) team_row;
$$;
create or replace function public.rotate_team_invite(p_team_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid:=auth.uid(); v_invite_code text;
begin
 if v_user_id is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if not exists(select 1 from public.teams t where t.id=p_team_id and t.owner_user_id=v_user_id) then raise exception 'Only the team captain can rotate this invite'; end if;
 v_invite_code:=encode(extensions.gen_random_bytes(24),'hex');
 update public.teams set invite_code_hash=encode(extensions.digest(v_invite_code,'sha256'),'hex') where id=p_team_id and owner_user_id=v_user_id;
 return jsonb_build_object('team_id',p_team_id,'invite_code',v_invite_code);
end; $$;
revoke all on function public.create_team(text,public.tournament_mode) from public,anon;
revoke all on function public.join_team_by_code(text) from public,anon;
revoke all on function public.get_my_teams() from public,anon;
revoke all on function public.rotate_team_invite(uuid) from public,anon;
grant execute on function public.create_team(text,public.tournament_mode) to authenticated;
grant execute on function public.join_team_by_code(text) to authenticated;
grant execute on function public.get_my_teams() to authenticated;
grant execute on function public.rotate_team_invite(uuid) to authenticated;
