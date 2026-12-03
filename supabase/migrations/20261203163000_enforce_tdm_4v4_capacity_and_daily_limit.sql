-- TDM capacity is exactly two 4-player teams (8 players total).
-- Schedule at most four TDM tournaments per India-local calendar day.
create or replace function public.admin_create_tournament(
 p_title text,p_mode public.tournament_mode,p_map public.tournament_map,
 p_entry_fee_paise integer,p_team_size smallint,p_min_teams smallint,p_max_teams smallint,
 p_prize_structure jsonb,p_starts_at timestamptz,p_registration_closes_at timestamptz,
 p_rules jsonb default '{}'::jsonb
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_daily_count integer;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if length(trim(p_title)) not between 3 and 100 then raise exception 'Title must be 3–100 characters'; end if;
 if p_entry_fee_paise < 0 or p_min_teams < 1 or p_max_teams < p_min_teams then raise exception 'Invalid fee or slot range'; end if;
 if (p_mode='solo' and p_team_size<>1) or (p_mode='duo' and p_team_size<>2) or (p_mode='squad' and p_team_size<>4) then raise exception 'Mode/team size mismatch'; end if;
 if p_mode='tdm' then
  if p_team_size<>4 or p_map<>'tdm' or p_min_teams<>2 or p_max_teams<>2 then raise exception 'TDM must be exactly 2 teams of 4 players (8 players total)'; end if;
  if p_entry_fee_paise not in (1000,2000,3000,4000) then raise exception 'TDM entry fee must be ₹10, ₹20, ₹30 or ₹40 per player'; end if;
  if p_starts_at is null then raise exception 'TDM match date and time are required'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('bgmi-tdm-day:'||(p_starts_at at time zone 'Asia/Kolkata')::date::text,0));
  select count(*) into v_daily_count from public.tournaments t where t.mode='tdm' and t.status<>'cancelled' and (t.starts_at at time zone 'Asia/Kolkata')::date=(p_starts_at at time zone 'Asia/Kolkata')::date;
  if v_daily_count>=4 then raise exception 'Maximum 4 TDM tournaments can be scheduled per day'; end if;
 elsif p_map='tdm' then raise exception 'Use Livik, Erangel or Miramar';
 elsif p_map='livik' and p_min_teams<8 then raise exception 'Livik minimum is 8 players/teams';
 elsif p_map in ('erangel','miramar') and p_min_teams<14 then raise exception 'Erangel/Miramar minimum is 14 players/teams';
 end if;
 if p_starts_at is not null and p_registration_closes_at is not null and p_registration_closes_at>=p_starts_at then raise exception 'Registration must close before match start'; end if;
 if p_prize_structure is null or jsonb_typeof(p_prize_structure)<>'object' then raise exception 'Prize structure must be JSON object'; end if;
 insert into public.tournaments(title,mode,map,entry_fee_paise,team_size,min_teams,max_teams,prize_structure,starts_at,registration_closes_at,status,rules)
 values(trim(p_title),p_mode,p_map,p_entry_fee_paise,p_team_size,p_min_teams,p_max_teams,p_prize_structure,p_starts_at,p_registration_closes_at,'draft',coalesce(p_rules,'{}'::jsonb)) returning id into v_id;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'tournament.created','tournament',v_id::text,jsonb_build_object('title',trim(p_title),'mode',p_mode,'map',p_map));
 return v_id;
end $$;

create or replace function public.admin_update_tournament(
 p_tournament_id uuid,p_title text,p_mode public.tournament_mode,p_map public.tournament_map,
 p_entry_fee_paise integer,p_team_size smallint,p_min_teams smallint,p_max_teams smallint,
 p_prize_structure jsonb,p_starts_at timestamptz,p_registration_closes_at timestamptz,
 p_rules jsonb default '{}'::jsonb
) returns void language plpgsql security definer set search_path='' as $$
declare v_daily_count integer;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 perform 1 from public.tournaments where id=p_tournament_id and status='draft' for update;
 if not found then raise exception 'Tournament not found or no longer draft'; end if;
 if length(trim(p_title)) not between 3 and 100 or p_entry_fee_paise<0 or p_min_teams<1 or p_max_teams<p_min_teams then raise exception 'Title/fee/slot values invalid'; end if;
 if (p_mode='solo' and p_team_size<>1) or (p_mode='duo' and p_team_size<>2) or (p_mode='squad' and p_team_size<>4) then raise exception 'Mode/team size mismatch'; end if;
 if p_mode='tdm' then
  if p_team_size<>4 or p_map<>'tdm' or p_min_teams<>2 or p_max_teams<>2 then raise exception 'TDM must be exactly 2 teams of 4 players (8 players total)'; end if;
  if p_entry_fee_paise not in (1000,2000,3000,4000) then raise exception 'TDM entry fee must be ₹10, ₹20, ₹30 or ₹40 per player'; end if;
  if p_starts_at is null then raise exception 'TDM match date and time are required'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('bgmi-tdm-day:'||(p_starts_at at time zone 'Asia/Kolkata')::date::text,0));
  select count(*) into v_daily_count from public.tournaments t where t.mode='tdm' and t.status<>'cancelled' and t.id<>p_tournament_id and (t.starts_at at time zone 'Asia/Kolkata')::date=(p_starts_at at time zone 'Asia/Kolkata')::date;
  if v_daily_count>=4 then raise exception 'Maximum 4 TDM tournaments can be scheduled per day'; end if;
 elsif p_map='tdm' then raise exception 'Use Livik, Erangel or Miramar';
 elsif p_map='livik' and p_min_teams<8 then raise exception 'Livik minimum is 8 players/teams';
 elsif p_map in ('erangel','miramar') and p_min_teams<14 then raise exception 'Erangel/Miramar minimum is 14 players/teams';
 end if;
 if p_starts_at is not null and p_registration_closes_at is not null and p_registration_closes_at>=p_starts_at then raise exception 'Registration must close before match start'; end if;
 if p_prize_structure is null or jsonb_typeof(p_prize_structure)<>'object' then raise exception 'Prize structure must be JSON object'; end if;
 update public.tournaments set title=trim(p_title),mode=p_mode,map=p_map,entry_fee_paise=p_entry_fee_paise,team_size=p_team_size,min_teams=p_min_teams,max_teams=p_max_teams,prize_structure=p_prize_structure,starts_at=p_starts_at,registration_closes_at=p_registration_closes_at,rules=coalesce(p_rules,'{}'::jsonb),updated_at=now() where id=p_tournament_id and status='draft';
 if not found then raise exception 'Tournament not found or no longer draft'; end if;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'tournament.updated','tournament',p_tournament_id::text,jsonb_build_object('title',trim(p_title),'mode',p_mode,'map',p_map));
end $$;

-- TDM winner receives a cash-prize record only; runner-up receives points only.
create or replace function public.admin_record_match_result(
 p_registration_id uuid,p_placement smallint,p_kills smallint,p_points integer,p_prize_paise bigint
) returns uuid language plpgsql security definer set search_path='' as $$
declare v_r public.registrations%rowtype; v_t public.tournaments%rowtype; v_result uuid;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if p_placement<1 or p_kills<0 or p_points<0 or p_prize_paise<0 then raise exception 'Invalid result values'; end if;
 select * into v_r from public.registrations where id=p_registration_id for update;
 if not found then raise exception 'Registration not found'; end if;
 select * into v_t from public.tournaments where id=v_r.tournament_id for update;
 if v_t.status not in ('live','completed') then raise exception 'Tournament must be live or completed to record results'; end if;
 if p_placement>v_t.max_teams then raise exception 'Placement exceeds tournament slots'; end if;
 if v_r.status<>'confirmed' then raise exception 'Only confirmed registrations can receive results'; end if;
 if v_t.mode='tdm' then
  if p_placement>2 then raise exception 'TDM placement must be 1 (winner) or 2 (loser)'; end if;
  if p_placement=1 and (p_points>0 or p_prize_paise<=0) then raise exception 'Winning TDM team receives a cash prize only'; end if;
  if p_placement=2 and (p_prize_paise>0 or p_points=0) then raise exception 'Losing TDM team receives points only'; end if;
 end if;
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

create or replace function public.admin_correct_match_result(
 p_result_id uuid,p_placement smallint,p_kills smallint,p_points integer,p_prize_paise bigint
) returns void language plpgsql security definer set search_path='' as $$
declare v_m public.match_results%rowtype; v_r public.registrations%rowtype; v_t public.tournaments%rowtype; v_old record; v_ref uuid:=gen_random_uuid();
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if p_placement<1 or p_kills<0 or p_points<0 or p_prize_paise<0 then raise exception 'Invalid result values'; end if;
 select * into v_m from public.match_results where id=p_result_id for update;
 if not found then raise exception 'Result not found'; end if;
 select * into v_r from public.registrations where id=v_m.registration_id for update;
 select * into v_t from public.tournaments where id=v_m.tournament_id for update;
 if v_t.status not in ('live','completed') then raise exception 'Tournament must be live/completed'; end if;
 if p_placement>v_t.max_teams then raise exception 'Placement exceeds slots'; end if;
 if v_t.mode='tdm' then
  if p_placement>2 then raise exception 'TDM placement must be 1 or 2'; end if;
  if p_placement=1 and (p_points>0 or p_prize_paise<=0) then raise exception 'Winning TDM team receives a cash prize only'; end if;
  if p_placement=2 and (p_prize_paise>0 or p_points=0) then raise exception 'Losing TDM team receives points only'; end if;
 end if;
 for v_old in select user_id,sum(points)::integer as net_points from public.points_ledger where reference like 'match-result:'||p_result_id::text||'%' or reference like 'match-correction:'||p_result_id::text||'%' group by user_id having sum(points)<>0 loop
  insert into public.points_ledger(user_id,points,reason,reference) values(v_old.user_id,-v_old.net_points,'result_correction_reversal','match-correction:'||p_result_id::text||':'||v_ref::text||':'||v_old.user_id::text);
 end loop;
 update public.match_results set placement=p_placement,kills=p_kills,points=p_points,prize_paise=p_prize_paise,verified_by=auth.uid(),verified_at=now() where id=p_result_id;
 if p_points>0 then
  if v_r.team_id is not null then
   insert into public.points_ledger(user_id,points,reason,reference) select tm.user_id,p_points,'verified_match_result','match-result:'||p_result_id::text||':'||v_ref::text||':'||tm.user_id::text from public.team_members tm where tm.team_id=v_r.team_id and tm.status='accepted';
  else
   insert into public.points_ledger(user_id,points,reason,reference) values(v_r.captain_user_id,p_points,'verified_match_result','match-result:'||p_result_id::text||':'||v_ref::text||':'||v_r.captain_user_id::text);
  end if;
 end if;
 insert into public.notifications(user_id,category,title,body) select distinct recipients.user_id,'result','Result corrected',coalesce(v_t.title,'Tournament')||' result was corrected by admin. Updated points: '||p_points::text from (select v_r.captain_user_id as user_id union select tm.user_id from public.team_members tm where tm.team_id=v_r.team_id and tm.status='accepted') recipients;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'match_result.corrected','match_result',p_result_id::text,jsonb_build_object('correction_id',v_ref,'placement',p_placement,'kills',p_kills,'points',p_points,'prize_paise',p_prize_paise));
end $$;
