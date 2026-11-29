create or replace function public.create_support_ticket(p_registration_id uuid,p_category text,p_subject text,p_message text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_id uuid; v_recent integer;
begin
 if v_uid is null then raise exception 'Sign in required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_uid::text,0));
 if p_category not in ('registration','payment','result','team','technical','other') then raise exception 'Invalid ticket category'; end if;
 if length(trim(p_subject)) not between 5 and 120 or length(trim(p_message)) not between 20 and 2000 then raise exception 'Subject/message length invalid'; end if;
 if p_registration_id is not null and not exists(select 1 from public.registrations r where r.id=p_registration_id and (r.captain_user_id=v_uid or exists(select 1 from public.team_members tm where tm.team_id=r.team_id and tm.user_id=v_uid and tm.status='accepted'))) then raise exception 'Registration not associated with your account'; end if;
 select count(*) into v_recent from public.support_tickets where user_id=v_uid and created_at>now()-interval '1 hour';
 if v_recent>=5 then raise exception 'Support ticket rate limit reached; try again later'; end if;
 insert into public.support_tickets(user_id,registration_id,category,subject,message) values(v_uid,p_registration_id,p_category,trim(p_subject),trim(p_message)) returning id into v_id;
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(v_uid,'support.ticket_created','support_ticket',v_id::text,jsonb_build_object('category',p_category));
 return v_id;
end $$;