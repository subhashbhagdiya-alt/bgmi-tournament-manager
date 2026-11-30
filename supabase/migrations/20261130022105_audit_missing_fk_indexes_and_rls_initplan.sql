-- Audit follow-up: cover foreign-key columns and optimize the coupon owner RLS predicate.
-- Safe additive indexes; no data or existing index is removed.
create index if not exists app_admins_added_by_idx on public.app_admins (added_by);
create index if not exists audit_logs_actor_user_id_idx on public.audit_logs (actor_user_id);
create index if not exists free_entry_coupons_registration_id_idx on public.free_entry_coupons (registration_id);
create index if not exists free_entry_coupons_user_id_idx on public.free_entry_coupons (user_id);
create index if not exists match_results_registration_id_idx on public.match_results (registration_id);
create index if not exists match_results_verified_by_idx on public.match_results (verified_by);
create index if not exists notifications_user_id_idx on public.notifications (user_id);
create index if not exists payment_transactions_registration_id_idx on public.payment_transactions (registration_id);
create index if not exists registrations_team_id_idx on public.registrations (team_id);
create index if not exists support_tickets_registration_id_idx on public.support_tickets (registration_id);
create index if not exists support_tickets_responded_by_idx on public.support_tickets (responded_by);
create index if not exists support_tickets_user_id_idx on public.support_tickets (user_id);
create index if not exists wallet_ledger_transaction_id_idx on public.wallet_ledger (transaction_id);

drop policy if exists free_entry_coupons_owner_read on public.free_entry_coupons;
create policy free_entry_coupons_owner_read
on public.free_entry_coupons
for select
to authenticated
using (user_id = (select auth.uid()));
