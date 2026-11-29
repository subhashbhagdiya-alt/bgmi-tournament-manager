drop function if exists public.admin_get_registrations(uuid);
create function public.admin_get_registrations(p_tournament_id uuid)
returns table(registration_id uuid,captain_user_id uuid,team_id uuid,team_name text,gaming_name text,status public.registration_status,entry_fee_paise integer,roster jsonb)
language sql stable security definer set search_path='' as $$
 select r.id,r.captain_user_id,r.team_id,t.name,pg.gaming_name,r.status,r.entry_fee_paise,
 case when r.team_id is null then jsonb_build_array(jsonb_build_object('user_id',r.captain_user_id,'display_name',p.display_name,'gaming_name',pg.gaming_name,'gaming_uid',pg.gaming_uid))
 else coalesce((select jsonb_agg(jsonb_build_object('user_id',tm.user_id,'display_name',pr.display_name,'gaming_name',g.gaming_name,'gaming_uid',g.gaming_uid) order by pr.display_name) from public.team_members tm left join public.profiles pr on pr.user_id=tm.user_id left join public.player_game_profiles g on g.user_id=tm.user_id and g.game='BGMI' where tm.team_id=r.team_id and tm.status='accepted'),'[]'::jsonb) end
 from public.registrations r left join public.teams t on t.id=r.team_id left join public.player_game_profiles pg on pg.user_id=r.captain_user_id and pg.game='BGMI' left join public.profiles p on p.user_id=r.captain_user_id
 where r.tournament_id=p_tournament_id and public.is_app_admin() order by r.created_at
$$;
revoke all on function public.admin_get_registrations(uuid) from public,anon;grant execute on function public.admin_get_registrations(uuid) to authenticated;