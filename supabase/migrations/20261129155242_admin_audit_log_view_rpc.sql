create or replace function public.admin_list_audit_logs()
returns table(log_id bigint,actor_user_id uuid,action text,entity_type text,entity_id text,request_id text,details jsonb,created_at timestamptz)
language sql stable security definer set search_path='' as $$
 select a.id,a.actor_user_id,a.action,a.entity_type,a.entity_id,a.request_id,a.details,a.created_at from public.audit_logs a where public.is_app_admin() order by a.created_at desc limit 100
$$;
revoke all on function public.admin_list_audit_logs() from public,anon;grant execute on function public.admin_list_audit_logs() to authenticated;