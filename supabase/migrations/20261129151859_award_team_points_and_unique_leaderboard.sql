-- Award verified result points to each active team member and keep leaderboard users distinct.
create or replace function public.admin_record_match_result(p_registration_id uuid,p_placement smallint,p_kills smallint,p_points integer,p_prize_paise bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_r public.registrations%rowtype; v_t public.tournaments%rowtype; v_result uuid;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if p_placement<1 or p_kills<0 or p_points<0 or p_prize_paise<0 then raise exception 'Invalid result values'; end if;
 select * into v_r from public.registrations where id=p_registration_id for update; if not found then raise exception 'Registration not found'; end if;
 select * into v_t from public.tournaments where id=v_r.tournament_id for update; if v_t.status not in ('live','completed') then raise exception 'Tournament must be live or completed to record results'; end if;
 if v_r.status<>'confirmed' then raise exception 'Only confirmed registrations can receive results'; end if;
 insert into public.match_results(tournament_id,registration_id,placement,kills,points,prize_paise,verified_by,verified_at) values(v_t.id,v_r.id,p_placement,p_kills,p_points,p_prize_paise,auth.uid(),now()) returning id into v_result;
 if p_points>0 then
  if v_r.team_id is not null then
   insert into public.points_ledger(user_id,points,reason,reference) select tm.user_id,p_points,'verified_match_result','match-result:'||v_result::text||':'||tm.user_id::text from public.team_members tm where tm.team_id=v_r.team_id and tm.status='accepted';
  else
   insert into public.points_ledger(user_id,points,reason,reference) values(v_r.captain_user_id,p_points,'verified_match_result','match-result:'||v_result::text||':'||v_r.captain_user_id::text);
  end if;
 end if;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'match_result.verified','match_result',v_result::text,jsonb_build_object('registration_id',v_r.id,'placement',p_placement,'kills',p_kills,'points_per_player',p_points,'prize_paise',p_prize_paise));
 return v_result;
end $$;
create or replace function public.get_public_leaderboard()
returns table(player_name text,points bigint) language sql stable security definer set search_path='' as $$
 select coalesce(pg.gaming_name,p.display_name,'Player'),sum(pl.points)::bigint
 from public.points_ledger pl left join public.player_game_profiles pg on pg.user_id=pl.user_id and pg.game='BGMI' left join public.profiles p on p.user_id=pl.user_id
 group by pl.user_id,coalesce(pg.gaming_name,p.display_name,'Player') having sum(pl.points)>0 order by sum(pl.points) desc limit 50
$$;
