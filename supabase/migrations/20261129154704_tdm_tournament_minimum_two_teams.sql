create or replace function public.admin_create_tournament(p_title text,p_mode public.tournament_mode,p_map public.tournament_map,p_entry_fee_paise integer,p_team_size smallint,p_min_teams smallint,p_max_teams smallint,p_prize_structure jsonb,p_starts_at timestamptz,p_registration_closes_at timestamptz,p_rules jsonb default '{}'::jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if length(trim(p_title)) not between 3 and 100 then raise exception 'Title must be 3–100 characters'; end if;
 if p_entry_fee_paise < 0 or p_min_teams < 1 or p_max_teams < p_min_teams then raise exception 'Invalid fee or slot range'; end if;
 if (p_mode='solo' and p_team_size<>1) or (p_mode='duo' and p_team_size<>2) or (p_mode='squad' and p_team_size<>4) then raise exception 'Mode/team size mismatch'; end if;
 if p_mode='tdm' and (p_team_size<>4 or p_map<>'tdm' or p_min_teams<2) then raise exception 'TDM requires 4-player teams and at least two teams'; end if;
 if p_mode<>'tdm' and p_map='tdm' then raise exception 'Use Livik, Erangel or Miramar'; end if;
 if p_map='livik' and p_mode<>'tdm' and p_min_teams<8 then raise exception 'Livik minimum is 8 players/teams'; end if;
 if p_map in ('erangel','miramar') and p_mode<>'tdm' and p_min_teams<14 then raise exception 'Erangel/Miramar minimum is 14 players/teams'; end if;
 if p_starts_at is not null and p_registration_closes_at is not null and p_registration_closes_at>=p_starts_at then raise exception 'Registration must close before match start'; end if;
 if p_prize_structure is null or jsonb_typeof(p_prize_structure)<>'object' then raise exception 'Prize structure must be JSON object'; end if;
 insert into public.tournaments(title,mode,map,entry_fee_paise,team_size,min_teams,max_teams,prize_structure,starts_at,registration_closes_at,status,rules) values(trim(p_title),p_mode,p_map,p_entry_fee_paise,p_team_size,p_min_teams,p_max_teams,p_prize_structure,p_starts_at,p_registration_closes_at,'draft',coalesce(p_rules,'{}'::jsonb)) returning id into v_id;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'tournament.created','tournament',v_id::text,jsonb_build_object('title',trim(p_title),'mode',p_mode,'map',p_map));return v_id;
end $$;
create or replace function public.admin_update_tournament(p_tournament_id uuid,p_title text,p_mode public.tournament_mode,p_map public.tournament_map,p_entry_fee_paise integer,p_team_size smallint,p_min_teams smallint,p_max_teams smallint,p_prize_structure jsonb,p_starts_at timestamptz,p_registration_closes_at timestamptz,p_rules jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_app_admin() then raise exception 'Admin access required'; end if;
 if length(trim(p_title)) not between 3 and 100 or p_entry_fee_paise<0 or p_min_teams<1 or p_max_teams<p_min_teams then raise exception 'Title/fee/slot values invalid'; end if;
 if (p_mode='solo' and p_team_size<>1) or (p_mode='duo' and p_team_size<>2) or (p_mode='squad' and p_team_size<>4) then raise exception 'Mode/team size mismatch'; end if;
 if p_mode='tdm' and (p_team_size<>4 or p_map<>'tdm' or p_min_teams<2) then raise exception 'TDM requires 4-player teams and at least two teams'; end if;
 if p_mode<>'tdm' and p_map='tdm' then raise exception 'Use Livik, Erangel or Miramar'; end if;
 if p_map='livik' and p_mode<>'tdm' and p_min_teams<8 then raise exception 'Livik minimum is 8 players/teams'; end if;
 if p_map in ('erangel','miramar') and p_mode<>'tdm' and p_min_teams<14 then raise exception 'Erangel/Miramar minimum is 14 players/teams'; end if;
 if p_starts_at is not null and p_registration_closes_at is not null and p_registration_closes_at>=p_starts_at then raise exception 'Registration must close before match start'; end if;
 if p_prize_structure is null or jsonb_typeof(p_prize_structure)<>'object' then raise exception 'Prize structure must be JSON object'; end if;
 update public.tournaments set title=trim(p_title),mode=p_mode,map=p_map,entry_fee_paise=p_entry_fee_paise,team_size=p_team_size,min_teams=p_min_teams,max_teams=p_max_teams,prize_structure=p_prize_structure,starts_at=p_starts_at,registration_closes_at=p_registration_closes_at,rules=coalesce(p_rules,'{}'::jsonb),updated_at=now() where id=p_tournament_id and status='draft';
 if not found then raise exception 'Tournament not found or no longer draft'; end if;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(auth.uid(),'tournament.updated','tournament',p_tournament_id::text,jsonb_build_object('title',trim(p_title),'mode',p_mode,'map',p_map));
end $$;