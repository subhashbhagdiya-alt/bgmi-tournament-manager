-- Admin allow-list, tournament lifecycle, room credentials and registration RPCs.
create table if not exists public.app_admins (
 user_id uuid primary key references auth.users(id) on delete cascade,
 added_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;
create or replace function public.is_app_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.app_admins a where a.user_id=(select auth.uid())) $$;
revoke all on function public.is_app_admin() from public,anon; grant execute on function public.is_app_admin() to authenticated;
create unique index if not exists registrations_tournament_captain_unique on public.registrations(tournament_id,captain_user_id);
create unique index if not exists registrations_tournament_team_unique on public.registrations(tournament_id,team_id) where team_id is not null;

create or replace function public.admin_create_tournament(p_title text,p_mode public.tournament_mode,p_map public.tournament_map,p_entry_fee_paise integer,p_team_size smallint,p_min_teams smallint,p_max_teams smallint,p_prize_structure jsonb,p_starts_at timestamptz,p_registration_closes_at timestamptz,p_rules jsonb default '{}'::jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if length(trim(p_title)) not between 3 and 100 then raise exception 'Title must be 3–100 characters'; end if;
 if p_entry_fee_paise < 0 or p_min_teams < 1 or p_max_teams < p_min_teams then raise exception 'Invalid fee or slot range'; end if;
 if (p_mode='solo' and p_team_size<>1) or (p_mode='duo' and p_team_size<>2) or (p_mode='squad' and p_team_size<>4) then raise exception 'Mode/team size mismatch'; end if;
 if p_mode='tdm' and (p_team_size<>4 or p_map<>'tdm') then raise exception 'TDM requires 4-player teams and TDM map'; end if;
 if p_mode<>'tdm' and p_map='tdm' then raise exception 'Use Livik, Erangel or Miramar'; end if;
 if p_map='livik' and p_mode<>'tdm' and p_min_teams<8 then raise exception 'Livik minimum is 8 players/teams'; end if;
 if p_map in ('erangel','miramar') and p_mode<>'tdm' and p_min_teams<14 then raise exception 'Erangel/Miramar minimum is 14 players/teams'; end if;
 if p_starts_at is not null and p_registration_closes_at is not null and p_registration_closes_at>=p_starts_at then raise exception 'Registration must close before match start'; end if;
 if jsonb_typeof(p_prize_structure)<>'object' then raise exception 'Prize structure must be JSON object'; end if;
 insert into public.tournaments(title,mode,map,entry_fee_paise,team_size,min_teams,max_teams,prize_structure,starts_at,registration_closes_at,status,rules) values(trim(p_title),p_mode,p_map,p_entry_fee_paise,p_team_size,p_min_teams,p_max_teams,p_prize_structure,p_starts_at,p_registration_closes_at,'draft',coalesce(p_rules,'{}'::jsonb)) returning id into v_id;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'tournament.created','tournament',v_id::text,jsonb_build_object('title',trim(p_title),'mode',p_mode,'map',p_map));
 return v_id;
end $$;
revoke all on function public.admin_create_tournament(text,public.tournament_mode,public.tournament_map,integer,smallint,smallint,smallint,jsonb,timestamptz,timestamptz,jsonb) from public,anon;
grant execute on function public.admin_create_tournament(text,public.tournament_mode,public.tournament_map,integer,smallint,smallint,smallint,jsonb,timestamptz,timestamptz,jsonb) to authenticated;

create or replace function public.admin_set_tournament_status(p_tournament_id uuid,p_status public.tournament_status) returns void language plpgsql security definer set search_path='' as $$
declare v_old public.tournament_status;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 select status into v_old from public.tournaments where id=p_tournament_id for update; if not found then raise exception 'Tournament not found'; end if;
 if p_status='open' and v_old not in ('draft','open') then raise exception 'Cannot reopen'; end if;
 if p_status='live' and v_old not in ('open','full','locked') then raise exception 'Tournament must be open/full/locked first'; end if;
 if p_status='completed' and v_old<>'live' then raise exception 'Only live tournaments can complete'; end if;
 if p_status='cancelled' and v_old in ('completed','cancelled') then raise exception 'Tournament finalized'; end if;
 update public.tournaments set status=p_status,updated_at=now() where id=p_tournament_id;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'tournament.status_changed','tournament',p_tournament_id::text,jsonb_build_object('from',v_old,'to',p_status));
end $$;
revoke all on function public.admin_set_tournament_status(uuid,public.tournament_status) from public,anon; grant execute on function public.admin_set_tournament_status(uuid,public.tournament_status) to authenticated;

create or replace function public.admin_set_room_credentials(p_tournament_id uuid,p_room_id text,p_password text) returns void language plpgsql security definer set search_path='' as $$
declare v_start timestamptz;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if length(trim(p_room_id)) not between 1 and 64 or length(p_password) not between 1 and 64 then raise exception 'Room ID/password length invalid'; end if;
 select starts_at into v_start from public.tournaments where id=p_tournament_id for update; if not found then raise exception 'Tournament not found'; end if;
 insert into public.tournament_room_credentials(tournament_id,room_id,room_password,reveal_at,updated_at) values(p_tournament_id,trim(p_room_id),p_password,coalesce(v_start,now()+interval '1 hour')-interval '5 minutes',now()) on conflict(tournament_id) do update set room_id=excluded.room_id,room_password=excluded.room_password,reveal_at=excluded.reveal_at,updated_at=now();
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'room_credentials.updated','tournament',p_tournament_id::text,jsonb_build_object('reveal_at',coalesce(v_start,now()+interval '1 hour')-interval '5 minutes'));
end $$;
revoke all on function public.admin_set_room_credentials(uuid,text,text) from public,anon; grant execute on function public.admin_set_room_credentials(uuid,text,text) to authenticated;
create or replace function public.admin_list_tournaments() returns setof public.tournaments language sql stable security definer set search_path='' as $$ select t.* from public.tournaments t where public.is_app_admin() order by t.created_at desc $$;
revoke all on function public.admin_list_tournaments() from public,anon; grant execute on function public.admin_list_tournaments() to authenticated;

create or replace function public.register_for_tournament(p_tournament_id uuid,p_team_id uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare v_t public.tournaments%rowtype; v_uid uuid:=auth.uid(); v_reg uuid; v_count integer; v_owner uuid;
begin
 if v_uid is null then raise exception 'Sign in required'; end if;
 select * into v_t from public.tournaments where id=p_tournament_id for update; if not found then raise exception 'Tournament not found'; end if;
 if v_t.status<>'open' then raise exception 'Registration closed'; end if;
 if v_t.registration_closes_at is not null and now()>=v_t.registration_closes_at then raise exception 'Registration deadline passed'; end if;
 if v_t.starts_at is not null and now()>=v_t.starts_at then raise exception 'Match started'; end if;
 if not exists(select 1 from public.player_game_profiles pg where pg.user_id=v_uid and pg.game='BGMI' and length(pg.gaming_uid)>=5 and length(pg.gaming_name)>=2) then raise exception 'Complete BGMI profile first'; end if;
 if v_t.team_size=1 then if p_team_id is not null then raise exception 'Solo registration does not take team'; end if;
 else
  if p_team_id is null then raise exception 'Team required'; end if;
  select owner_user_id into v_owner from public.teams where id=p_team_id and mode=v_t.mode for update; if not found then raise exception 'Team/mode not found'; end if;
  if v_owner<>v_uid then raise exception 'Only captain registers'; end if;
  select count(*) into v_count from public.team_members where team_id=p_team_id and status='accepted'; if v_count<>v_t.team_size then raise exception 'Roster incomplete'; end if;
  if exists(select 1 from public.team_members tm left join public.player_game_profiles pg on pg.user_id=tm.user_id and pg.game='BGMI' where tm.team_id=p_team_id and tm.status='accepted' and (pg.user_id is null or length(pg.gaming_uid)<5 or length(pg.gaming_name)<2)) then raise exception 'All teammates must complete profiles'; end if;
 end if;
 if exists(select 1 from public.registrations r where r.tournament_id=p_tournament_id and (r.captain_user_id=v_uid or (p_team_id is not null and r.team_id=p_team_id)) and r.status in ('pending','confirmed','waitlisted')) then raise exception 'Already registered'; end if;
 select count(*) into v_count from public.registrations where tournament_id=p_tournament_id and status in ('pending','confirmed'); if v_count>=v_t.max_teams then raise exception 'Slots full'; end if;
 insert into public.registrations(tournament_id,captain_user_id,team_id,status,entry_fee_paise) values(p_tournament_id,v_uid,p_team_id,case when v_t.entry_fee_paise=0 then 'confirmed'::public.registration_status else 'pending'::public.registration_status end,v_t.entry_fee_paise*v_t.team_size) returning id into v_reg;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(v_uid,'registration.created','registration',v_reg::text,jsonb_build_object('tournament_id',p_tournament_id,'team_id',p_team_id,'status',case when v_t.entry_fee_paise=0 then 'confirmed' else 'pending' end));
 return v_reg;
end $$;
revoke all on function public.register_for_tournament(uuid,uuid) from public,anon; grant execute on function public.register_for_tournament(uuid,uuid) to authenticated;
create or replace function public.get_my_registrations() returns table(registration_id uuid,tournament_id uuid,tournament_title text,mode public.tournament_mode,map public.tournament_map,starts_at timestamptz,status public.registration_status,entry_fee_paise integer,team_id uuid) language sql stable security definer set search_path='' as $$ select r.id,r.tournament_id,t.title,t.mode,t.map,t.starts_at,r.status,r.entry_fee_paise,r.team_id from public.registrations r join public.tournaments t on t.id=r.tournament_id where r.captain_user_id=(select auth.uid()) $$;
revoke all on function public.get_my_registrations() from public,anon; grant execute on function public.get_my_registrations() to authenticated;
create or replace function public.cancel_my_registration(p_registration_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare v_r public.registrations%rowtype; v_t public.tournaments%rowtype;
begin
 select * into v_r from public.registrations where id=p_registration_id and captain_user_id=auth.uid() for update; if not found then raise exception 'Registration not found'; end if;
 select * into v_t from public.tournaments where id=v_r.tournament_id for update;
 if v_t.status not in ('draft','open') or (v_t.registration_closes_at is not null and now()>=v_t.registration_closes_at) then raise exception 'Cancellation deadline passed'; end if;
 if v_r.status not in ('pending','confirmed') then raise exception 'Cannot cancel'; end if;
 update public.registrations set status='cancelled' where id=v_r.id;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'registration.cancelled','registration',v_r.id::text,'{}');
end $$;
revoke all on function public.cancel_my_registration(uuid) from public,anon; grant execute on function public.cancel_my_registration(uuid) to authenticated;
