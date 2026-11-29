create table if not exists public.notifications(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,
 category text not null check(category in ('registration','tournament','result','room','system')),
 title text not null check(char_length(title) between 1 and 120),body text not null check(char_length(body) between 1 and 500),
 read_at timestamptz,created_at timestamptz not null default now());
alter table public.notifications enable row level security;
create policy "Users read own notifications" on public.notifications for select to authenticated using(user_id=(select auth.uid()));
revoke insert,update,delete on public.notifications from anon,authenticated;grant select on public.notifications to authenticated;
create or replace function public.get_my_notifications() returns table(id uuid,category text,title text,body text,read_at timestamptz,created_at timestamptz) language sql stable security definer set search_path='' as $$ select n.id,n.category,n.title,n.body,n.read_at,n.created_at from public.notifications n where n.user_id=(select auth.uid()) order by n.created_at desc limit 100 $$;
revoke all on function public.get_my_notifications() from public,anon;grant execute on function public.get_my_notifications() to authenticated;
create or replace function public.mark_notification_read(p_notification_id uuid) returns void language sql security definer set search_path='' as $$ update public.notifications set read_at=coalesce(read_at,now()) where id=p_notification_id and user_id=(select auth.uid()) $$;
revoke all on function public.mark_notification_read(uuid) from public,anon;grant execute on function public.mark_notification_read(uuid) to authenticated;
create or replace function public.notify_registration_created() returns trigger language plpgsql security definer set search_path='' as $$
declare v_title text;
begin
 select title into v_title from public.tournaments where id=new.tournament_id;
 if new.team_id is not null then insert into public.notifications(user_id,category,title,body) select tm.user_id,'registration','Team registered',coalesce(v_title,'Tournament')||' registration created. Current status: '||new.status::text from public.team_members tm where tm.team_id=new.team_id and tm.status='accepted';
 else insert into public.notifications(user_id,category,title,body) values(new.captain_user_id,'registration','Registration created',coalesce(v_title,'Tournament')||' registration status: '||new.status::text); end if;
 return new;
end $$;
drop trigger if exists registration_notify on public.registrations;create trigger registration_notify after insert on public.registrations for each row execute function public.notify_registration_created();
create or replace function public.notify_tournament_status_change() returns trigger language plpgsql security definer set search_path='' as $$
declare v_title text; v_body text;
begin
 if old.status is not distinct from new.status then return new; end if;
 v_title:=case new.status when 'open' then 'Registration opened' when 'live' then 'Match is live' when 'completed' then 'Tournament completed' when 'cancelled' then 'Tournament cancelled' when 'full' then 'Slots filled' else 'Tournament update' end;
 v_body:=new.title||' status changed to '||new.status::text||'.';
 insert into public.notifications(user_id,category,title,body) select distinct recipients.user_id,'tournament',v_title,v_body from (select r.captain_user_id as user_id from public.registrations r where r.tournament_id=new.id union select tm.user_id from public.registrations r join public.team_members tm on tm.team_id=r.team_id and tm.status='accepted' where r.tournament_id=new.id) recipients;
 return new;
end $$;
drop trigger if exists tournament_status_notify on public.tournaments;create trigger tournament_status_notify after update of status on public.tournaments for each row execute function public.notify_tournament_status_change();
create or replace function public.notify_result_posted() returns trigger language plpgsql security definer set search_path='' as $$
declare v_title text;
begin
 select t.title into v_title from public.tournaments t where t.id=new.tournament_id;
 insert into public.notifications(user_id,category,title,body) select distinct recipients.user_id,'result','Match result verified',coalesce(v_title,'Tournament')||' result posted. Earned points: '||new.points::text from (select r.captain_user_id as user_id from public.registrations r where r.id=new.registration_id union select tm.user_id from public.registrations r join public.team_members tm on tm.team_id=r.team_id and tm.status='accepted' where r.id=new.registration_id) recipients;
 return new;
end $$;
drop trigger if exists match_result_notify on public.match_results;create trigger match_result_notify after insert on public.match_results for each row execute function public.notify_result_posted();
