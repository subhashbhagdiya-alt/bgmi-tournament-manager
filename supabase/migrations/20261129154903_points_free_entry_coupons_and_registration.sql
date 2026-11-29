create table if not exists public.free_entry_coupons(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,
 mode public.tournament_mode not null check(mode in ('solo','duo','squad')),points_cost integer not null check(points_cost in (100,200,400)),
 status text not null default 'available' check(status in ('available','used','expired','revoked')),registration_id uuid references public.registrations(id),
 expires_at timestamptz not null default now()+interval '90 days',created_at timestamptz not null default now(),
 constraint free_entry_coupon_mode_cost check((mode='solo' and points_cost=100) or(mode='duo' and points_cost=200) or(mode='squad' and points_cost=400)),
 constraint free_entry_coupon_registration_status check((status='used' and registration_id is not null) or(status<>'used' and registration_id is null)));
alter table public.free_entry_coupons enable row level security;
drop policy if exists free_entry_coupons_owner_read on public.free_entry_coupons;
create policy free_entry_coupons_owner_read on public.free_entry_coupons for select to authenticated using(user_id=auth.uid());
revoke all on public.free_entry_coupons from anon,authenticated;grant select on public.free_entry_coupons to authenticated;
create or replace function public.redeem_points_for_free_entry(p_mode public.tournament_mode)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_cost integer; v_balance bigint; v_coupon uuid:=gen_random_uuid();
begin
 if v_uid is null then raise exception 'Sign in required'; end if;
 if p_mode='solo' then v_cost:=100; elsif p_mode='duo' then v_cost:=200; elsif p_mode='squad' then v_cost:=400; else raise exception 'TDM is not eligible for points redemption'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_uid::text,1));
 select coalesce(sum(points),0) into v_balance from public.points_ledger where user_id=v_uid;
 if v_balance<v_cost then raise exception 'Not enough points. Required: %',v_cost; end if;
 insert into public.points_ledger(user_id,points,reason,reference) values(v_uid,-v_cost,'free_entry_redeem','coupon:'||v_coupon::text);
 insert into public.free_entry_coupons(id,user_id,mode,points_cost) values(v_coupon,v_uid,p_mode,v_cost);
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(v_uid,'points.redeemed_for_free_entry','free_entry_coupon',v_coupon::text,jsonb_build_object('mode',p_mode,'cost',v_cost));
 return v_coupon;
end $$;
revoke all on function public.redeem_points_for_free_entry(public.tournament_mode) from public,anon;grant execute on function public.redeem_points_for_free_entry(public.tournament_mode) to authenticated;
create or replace function public.register_for_tournament(p_tournament_id uuid,p_team_id uuid,p_free_entry_coupon_id uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_t public.tournaments%rowtype; v_uid uuid:=auth.uid(); v_reg uuid; v_count integer; v_owner uuid; v_coupon public.free_entry_coupons%rowtype; v_fee integer;
begin
 if v_uid is null then raise exception 'Sign in required'; end if;
 select * into v_t from public.tournaments where id=p_tournament_id for update; if not found then raise exception 'Tournament not found'; end if;
 if v_t.status<>'open' then raise exception 'Registration is not open'; end if;
 if v_t.registration_closes_at is not null and now()>=v_t.registration_closes_at then raise exception 'Registration closed'; end if;
 if v_t.starts_at is not null and now()>=v_t.starts_at then raise exception 'Tournament already started'; end if;
 if not exists(select 1 from public.player_game_profiles pg where pg.user_id=v_uid and pg.game='BGMI' and length(pg.gaming_uid)>=5 and length(pg.gaming_name)>=2) then raise exception 'Complete BGMI profile first'; end if;
 if v_t.team_size=1 then if p_team_id is not null then raise exception 'Solo registration must not include a team'; end if;
 else
  if p_team_id is null then raise exception 'Team required for this mode'; end if;
  select owner_user_id into v_owner from public.teams where id=p_team_id and mode=v_t.mode for update; if not found then raise exception 'Team not found or mode mismatch'; end if;
  if v_owner<>v_uid then raise exception 'Only team captain can register'; end if;
  select count(*) into v_count from public.team_members where team_id=p_team_id and status='accepted'; if v_count<>v_t.team_size then raise exception 'Team roster must be complete'; end if;
  if exists(select 1 from public.team_members tm left join public.player_game_profiles pg on pg.user_id=tm.user_id and pg.game='BGMI' where tm.team_id=p_team_id and tm.status='accepted' and (pg.user_id is null or length(pg.gaming_uid)<5 or length(pg.gaming_name)<2)) then raise exception 'Every teammate must complete BGMI profile'; end if;
 end if;
 if exists(select 1 from public.registrations r where r.tournament_id=p_tournament_id and (r.captain_user_id=v_uid or (p_team_id is not null and r.team_id=p_team_id)) and r.status in ('pending','confirmed','waitlisted')) then raise exception 'Already registered'; end if;
 select count(*) into v_count from public.registrations where tournament_id=p_tournament_id and status in ('pending','confirmed'); if v_count>=v_t.max_teams then raise exception 'Tournament slots full'; end if;
 v_fee:=v_t.entry_fee_paise*v_t.team_size;
 if p_free_entry_coupon_id is not null then
  if v_t.mode='tdm' then raise exception 'TDM is not eligible for free-entry points'; end if;
  select * into v_coupon from public.free_entry_coupons where id=p_free_entry_coupon_id and user_id=v_uid for update;
  if not found or v_coupon.status<>'available' or v_coupon.expires_at<=now() then raise exception 'Coupon unavailable or expired'; end if;
  if v_coupon.mode<>v_t.mode then raise exception 'Coupon mode does not match tournament'; end if;
  v_fee:=0;
 end if;
 insert into public.registrations(tournament_id,captain_user_id,team_id,status,entry_fee_paise) values(p_tournament_id,v_uid,p_team_id,case when v_fee=0 then 'confirmed'::public.registration_status else 'pending'::public.registration_status end,v_fee) returning id into v_reg;
 if p_free_entry_coupon_id is not null then update public.free_entry_coupons set status='used',registration_id=v_reg where id=p_free_entry_coupon_id; end if;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(v_uid,'registration.created','registration',v_reg::text,jsonb_build_object('tournament_id',p_tournament_id,'team_id',p_team_id,'status',case when v_fee=0 then 'confirmed' else 'pending' end,'coupon_id',p_free_entry_coupon_id,'entry_fee_paise',v_fee));
 return v_reg;
end $$;
revoke all on function public.register_for_tournament(uuid,uuid,uuid) from public,anon;grant execute on function public.register_for_tournament(uuid,uuid,uuid) to authenticated;
drop function if exists public.register_for_tournament(uuid,uuid);