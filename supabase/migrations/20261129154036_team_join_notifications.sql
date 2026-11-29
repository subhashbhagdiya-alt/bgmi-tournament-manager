create or replace function public.notify_team_membership_change()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_team_name text; v_owner uuid; v_name text;
begin
 if new.status<>'accepted' or (tg_op='UPDATE' and old.status='accepted') then return new; end if;
 select name,owner_user_id into v_team_name,v_owner from public.teams where id=new.team_id;
 select coalesce(g.gaming_name,p.display_name,'Player') into v_name from public.profiles p left join public.player_game_profiles g on g.user_id=p.user_id and g.game='BGMI' where p.user_id=new.user_id;
 if v_owner<>new.user_id then insert into public.notifications(user_id,category,title,body) values(v_owner,'system','New teammate joined',coalesce(v_name,'A player')||' joined '||coalesce(v_team_name,'your team')||'.'); end if;
 insert into public.notifications(user_id,category,title,body) select tm.user_id,'system','Team roster update',coalesce(v_name,'A player')||' joined '||coalesce(v_team_name,'your team')||'.' from public.team_members tm where tm.team_id=new.team_id and tm.status='accepted' and tm.user_id<>new.user_id and tm.user_id<>v_owner;
 return new;
end $$;
drop trigger if exists team_membership_notify on public.team_members;
create trigger team_membership_notify after insert or update of status on public.team_members for each row execute function public.notify_team_membership_change();