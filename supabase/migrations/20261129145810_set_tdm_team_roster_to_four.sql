-- A TDM team represents one side of a 4v4 match, so each team holds four players.
create or replace function public.join_team_by_code(p_invite_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_team public.teams%rowtype;
  v_capacity integer;
  v_count integer;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if p_invite_code is null or p_invite_code !~ '^[0-9a-f]{48}$' then raise exception 'Invalid invite code'; end if;
  if not exists (select 1 from public.player_game_profiles pg where pg.user_id = v_user_id and pg.game = 'BGMI') then
    raise exception 'Save your BGMI Gaming UID and name before joining a team';
  end if;
  select * into v_team from public.teams t
  where t.invite_code_hash = encode(extensions.digest(p_invite_code, 'sha256'), 'hex')
  for update;
  if not found then raise exception 'Invalid or expired invite code'; end if;
  if exists (select 1 from public.team_members tm where tm.team_id = v_team.id and tm.user_id = v_user_id and tm.status = 'accepted'::public.team_member_status) then
    return jsonb_build_object('team_id', v_team.id, 'joined', true, 'already_member', true);
  end if;
  if exists (
    select 1 from public.team_members tm join public.teams t on t.id = tm.team_id
    where tm.user_id = v_user_id and tm.status = 'accepted'::public.team_member_status and t.mode = v_team.mode
  ) then raise exception 'You already belong to an active team in this mode'; end if;
  v_capacity := case v_team.mode
    when 'duo'::public.tournament_mode then 2
    when 'squad'::public.tournament_mode then 4
    when 'tdm'::public.tournament_mode then 4
    else 1
  end;
  select count(*) into v_count from public.team_members tm
  where tm.team_id = v_team.id and tm.status = 'accepted'::public.team_member_status;
  if v_count >= v_capacity then raise exception 'This team is already full'; end if;
  insert into public.team_members (team_id, user_id, status, joined_at)
  values (v_team.id, v_user_id, 'accepted'::public.team_member_status, now())
  on conflict (team_id, user_id) do update
    set status = 'accepted'::public.team_member_status, joined_at = now();
  return jsonb_build_object('team_id', v_team.id, 'joined', true, 'already_member', false);
end;
$$;
