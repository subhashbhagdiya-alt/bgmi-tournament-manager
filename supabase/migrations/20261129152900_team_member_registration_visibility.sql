drop function if exists public.get_my_registrations();
create function public.get_my_registrations()
returns table(registration_id uuid,tournament_id uuid,tournament_title text,mode public.tournament_mode,map public.tournament_map,starts_at timestamptz,status public.registration_status,entry_fee_paise integer,team_id uuid,is_captain boolean)
language sql stable security definer set search_path='' as $$
 select r.id,r.tournament_id,t.title,t.mode,t.map,t.starts_at,r.status,r.entry_fee_paise,r.team_id,(r.captain_user_id=(select auth.uid()))
 from public.registrations r join public.tournaments t on t.id=r.tournament_id
 where r.captain_user_id=(select auth.uid()) or exists(select 1 from public.team_members tm where tm.team_id=r.team_id and tm.user_id=(select auth.uid()) and tm.status='accepted')
 order by r.created_at desc
$$;
revoke all on function public.get_my_registrations() from public,anon;grant execute on function public.get_my_registrations() to authenticated;