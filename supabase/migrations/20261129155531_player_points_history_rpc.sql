create or replace function public.get_my_points_history()
returns table(ledger_id uuid,points integer,reason text,reference text,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select p.id,p.points,p.reason,p.reference,p.created_at from public.points_ledger p where p.user_id=auth.uid() order by p.created_at desc limit 50
$$;
revoke all on function public.get_my_points_history() from public,anon;grant execute on function public.get_my_points_history() to authenticated;