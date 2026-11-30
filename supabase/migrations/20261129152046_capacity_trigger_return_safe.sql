-- Correct capacity trigger handling for INSERT/UPDATE/DELETE events.
create or replace function public.sync_tournament_capacity_status()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_tournament_id uuid; v_total integer; v_max integer; v_status public.tournament_status;
begin
 if tg_op='DELETE' then v_tournament_id:=old.tournament_id; else v_tournament_id:=new.tournament_id; end if;
 select max_teams,status into v_max,v_status from public.tournaments where id=v_tournament_id for update;
 if not found then return null; end if;
 select count(*) into v_total from public.registrations where tournament_id=v_tournament_id and status in ('pending','confirmed','waitlisted');
 if v_status='open' and v_total>=v_max then update public.tournaments set status='full',updated_at=now() where id=v_tournament_id;
 elsif v_status='full' and v_total<v_max then update public.tournaments set status='open',updated_at=now() where id=v_tournament_id;
 end if;
 return null;
end $$;