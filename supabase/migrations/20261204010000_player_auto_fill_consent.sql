create table if not exists public.player_auto_fill_preferences (
 user_id uuid not null references auth.users(id) on delete cascade,
 mode public.tournament_mode not null check (mode in ('duo','squad','tdm')),
 allow_assignment boolean not null default false,
 allow_team_fill boolean not null default false,
 updated_at timestamptz not null default now(),
 primary key (user_id, mode)
);
alter table public.player_auto_fill_preferences enable row level security;
drop policy if exists "Players read own auto fill preferences" on public.player_auto_fill_preferences;
create policy "Players read own auto fill preferences" on public.player_auto_fill_preferences for select to authenticated using (user_id=(select auth.uid()));
revoke all on public.player_auto_fill_preferences from public,anon,authenticated;
grant select,insert,update on public.player_auto_fill_preferences to authenticated;
create policy "Players insert own auto fill preferences" on public.player_auto_fill_preferences for insert to authenticated with check (user_id=(select auth.uid()));
create policy "Players update own auto fill preferences" on public.player_auto_fill_preferences for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create or replace function public.set_my_auto_fill_preferences(p_mode public.tournament_mode,p_allow_assignment boolean,p_allow_team_fill boolean)
returns void language plpgsql security invoker set search_path='' as $func$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null then raise exception 'Authentication required' using errcode='28000'; end if;
 if p_mode not in ('duo'::public.tournament_mode,'squad'::public.tournament_mode,'tdm'::public.tournament_mode) then raise exception 'Auto-fill is available only for Duo, Squad and TDM'; end if;
 insert into public.player_auto_fill_preferences(user_id,mode,allow_assignment,allow_team_fill,updated_at)
 values(v_uid,p_mode,coalesce(p_allow_assignment,false),coalesce(p_allow_team_fill,false),now())
 on conflict(user_id,mode) do update set allow_assignment=excluded.allow_assignment,allow_team_fill=excluded.allow_team_fill,updated_at=now();
end $func$;
revoke all on function public.set_my_auto_fill_preferences(public.tournament_mode,boolean,boolean) from public,anon;
grant execute on function public.set_my_auto_fill_preferences(public.tournament_mode,boolean,boolean) to authenticated;
create or replace function public.get_my_teams()
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(team_row.data order by team_row.created_at desc),'[]'::jsonb)
 from (
  select t.created_at,jsonb_build_object(
   'id',t.id,'name',t.name,'mode',t.mode,'is_captain',(t.owner_user_id=(select auth.uid())),
   'auto_fill_ready',coalesce((select bool_and(coalesce(pref.allow_team_fill,false)) from public.team_members tm2 left join public.player_auto_fill_preferences pref on pref.user_id=tm2.user_id and pref.mode=t.mode where tm2.team_id=t.id and tm2.status='accepted'::public.team_member_status),false),
   'members',(select coalesce(jsonb_agg(jsonb_build_object('user_id',tm.user_id,'display_name',coalesce(p.display_name,'Player'),'gaming_name',pg.gaming_name,'allow_assignment',coalesce(pref.allow_assignment,false),'allow_team_fill',coalesce(pref.allow_team_fill,false)) order by tm.joined_at nulls last,tm.created_at),'[]'::jsonb)
    from public.team_members tm left join public.profiles p on p.user_id=tm.user_id left join public.player_game_profiles pg on pg.user_id=tm.user_id and pg.game='BGMI' left join public.player_auto_fill_preferences pref on pref.user_id=tm.user_id and pref.mode=t.mode
    where tm.team_id=t.id and tm.status='accepted'::public.team_member_status)
  ) as data
  from public.teams t where exists(select 1 from public.team_members tm where tm.team_id=t.id and tm.user_id=(select auth.uid()) and tm.status='accepted'::public.team_member_status)
 ) team_row;
$$;
revoke all on function public.get_my_teams() from public,anon;
grant execute on function public.get_my_teams() to authenticated;
