create or replace function public.admin_list_match_results()
returns table(result_id uuid,tournament_title text,registration_id uuid,participant text,placement smallint,kills smallint,points integer,prize_paise bigint,verified_at timestamptz)
language sql stable security definer set search_path='' as $$
 select mr.id,t.title,r.id,coalesce(tm.name,pg.gaming_name,p.display_name,'Player'),mr.placement,mr.kills,mr.points,mr.prize_paise,mr.verified_at
 from public.match_results mr join public.tournaments t on t.id=mr.tournament_id join public.registrations r on r.id=mr.registration_id
 left join public.teams tm on tm.id=r.team_id left join public.player_game_profiles pg on pg.user_id=r.captain_user_id and pg.game='BGMI' left join public.profiles p on p.user_id=r.captain_user_id
 where public.is_app_admin() order by mr.verified_at desc
$$;
revoke all on function public.admin_list_match_results() from public,anon;grant execute on function public.admin_list_match_results() to authenticated;
create or replace function public.admin_correct_match_result(p_result_id uuid,p_placement smallint,p_kills smallint,p_points integer,p_prize_paise bigint)
returns void language plpgsql security definer set search_path='' as $$
declare v_m public.match_results%rowtype; v_r public.registrations%rowtype; v_t public.tournaments%rowtype; v_old record; v_ref uuid:=gen_random_uuid();
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if p_placement<1 or p_kills<0 or p_points<0 or p_prize_paise<0 then raise exception 'Invalid result values'; end if;
 select * into v_m from public.match_results where id=p_result_id for update; if not found then raise exception 'Result not found'; end if;
 select * into v_r from public.registrations where id=v_m.registration_id for update; select * into v_t from public.tournaments where id=v_m.tournament_id for update;
 if v_t.status not in ('live','completed') then raise exception 'Tournament must be live/completed'; end if;
 if p_placement>v_t.max_teams then raise exception 'Placement exceeds slots'; end if;
 if v_t.mode='tdm' then if p_placement>2 then raise exception 'TDM placement must be 1 or 2'; end if; if p_placement=1 and p_points>0 then raise exception 'Winner may receive prize only'; end if; if p_placement=2 and (p_prize_paise>0 or p_points=0) then raise exception 'Loser receives points only'; end if; end if;
 for v_old in select user_id,sum(points)::integer as net_points from public.points_ledger where reference like 'match-result:'||p_result_id::text||'%' or reference like 'match-correction:'||p_result_id::text||'%' group by user_id having sum(points)<>0 loop insert into public.points_ledger(user_id,points,reason,reference) values(v_old.user_id,-v_old.net_points,'result_correction_reversal','match-correction:'||p_result_id::text||':'||v_ref::text||':'||v_old.user_id::text); end loop;
 update public.match_results set placement=p_placement,kills=p_kills,points=p_points,prize_paise=p_prize_paise,verified_by=auth.uid(),verified_at=now() where id=p_result_id;
 if p_points>0 then if v_r.team_id is not null then insert into public.points_ledger(user_id,points,reason,reference) select tm.user_id,p_points,'verified_match_result','match-result:'||p_result_id::text||':'||v_ref::text||':'||tm.user_id::text from public.team_members tm where tm.team_id=v_r.team_id and tm.status='accepted'; else insert into public.points_ledger(user_id,points,reason,reference) values(v_r.captain_user_id,p_points,'verified_match_result','match-result:'||p_result_id::text||':'||v_ref::text||':'||v_r.captain_user_id::text); end if; end if;
 insert into public.notifications(user_id,category,title,body) select distinct recipients.user_id,'result','Result corrected',coalesce(v_t.title,'Tournament')||' result was corrected by admin. Updated points: '||p_points::text from (select v_r.captain_user_id as user_id union select tm.user_id from public.team_members tm where tm.team_id=v_r.team_id and tm.status='accepted') recipients;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'match_result.corrected','match_result',p_result_id::text,jsonb_build_object('correction_id',v_ref,'placement',p_placement,'kills',p_kills,'points',p_points,'prize_paise',p_prize_paise));
end $$;
revoke all on function public.admin_correct_match_result(uuid,smallint,smallint,integer,bigint) from public,anon;grant execute on function public.admin_correct_match_result(uuid,smallint,smallint,integer,bigint) to authenticated;