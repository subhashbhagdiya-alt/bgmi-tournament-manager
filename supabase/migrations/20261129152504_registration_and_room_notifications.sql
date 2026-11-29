create or replace function public.notify_registration_status_change()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_title text;
begin
 if old.status is not distinct from new.status then return new; end if;
 select title into v_title from public.tournaments where id=new.tournament_id;
 insert into public.notifications(user_id,category,title,body)
 select distinct recipients.user_id,'registration','Registration update',coalesce(v_title,'Tournament')||' registration changed to '||new.status::text
 from (select new.captain_user_id as user_id union select tm.user_id from public.team_members tm where tm.team_id=new.team_id and tm.status='accepted') recipients;
 return new;
end $$;
drop trigger if exists registration_status_notify on public.registrations;
create trigger registration_status_notify after update of status on public.registrations for each row execute function public.notify_registration_status_change();
create or replace function public.notify_room_credentials_saved()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_title text; v_reveal timestamptz;
begin
 select title into v_title from public.tournaments where id=new.tournament_id; v_reveal:=new.reveal_at;
 insert into public.notifications(user_id,category,title,body)
 select distinct recipients.user_id,'room','Room details scheduled',coalesce(v_title,'Tournament')||' room credentials are saved. They become available in the app at '||to_char(v_reveal at time zone 'Asia/Kolkata','DD Mon YYYY HH24:MI')||' IST.'
 from (select r.captain_user_id as user_id from public.registrations r where r.tournament_id=new.tournament_id and r.status='confirmed' union select tm.user_id from public.registrations r join public.team_members tm on tm.team_id=r.team_id and tm.status='accepted' where r.tournament_id=new.tournament_id and r.status='confirmed') recipients;
 return new;
end $$;
drop trigger if exists room_credentials_notify on public.tournament_room_credentials;
create trigger room_credentials_notify after insert or update on public.tournament_room_credentials for each row execute function public.notify_room_credentials_saved();
