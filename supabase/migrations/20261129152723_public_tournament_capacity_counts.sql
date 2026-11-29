create or replace function public.get_tournament_capacity()
returns table(tournament_id uuid,active_count integer,confirmed_count integer)
language sql stable security definer set search_path='' as $$
 select t.id,count(r.id) filter(where r.status in ('pending','confirmed','waitlisted'))::integer,count(r.id) filter(where r.status='confirmed')::integer
 from public.tournaments t left join public.registrations r on r.tournament_id=t.id
 where t.status in ('open','full','locked','live','completed') group by t.id
$$;
revoke all on function public.get_tournament_capacity() from public;grant execute on function public.get_tournament_capacity() to anon,authenticated;