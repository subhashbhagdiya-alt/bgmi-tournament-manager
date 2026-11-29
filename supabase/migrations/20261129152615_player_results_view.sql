create or replace function public.get_my_match_results()
returns table(tournament_title text,placement smallint,kills smallint,points integer,prize_paise bigint,verified_at timestamptz)
language sql stable security definer set search_path='' as $$
 select t.title,mr.placement,mr.kills,mr.points,mr.prize_paise,mr.verified_at
 from public.match_results mr join public.tournaments t on t.id=mr.tournament_id join public.registrations r on r.id=mr.registration_id
 where r.captain_user_id=(select auth.uid()) or exists(select 1 from public.team_members tm where tm.team_id=r.team_id and tm.user_id=(select auth.uid()) and tm.status='accepted')
 order by mr.verified_at desc
$$;
revoke all on function public.get_my_match_results() from public,anon;grant execute on function public.get_my_match_results() to authenticated;