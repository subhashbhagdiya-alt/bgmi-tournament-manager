# Supabase schema and migrations

## Current database state

The connected Supabase project is `ztveuftgtgmaallxnabo` (Mumbai region). Its migration history currently contains these applied versions:

- `20261129135148_initial_secure_tournament_schema`
- `20261129135200_tighten_team_read_policies`
- `20261129135221_explicitly_block_client_audit_access`
- `20261129135409_gaming_profiles_and_private_room_credentials`
- `20261129135421_auto_reveal_room_details_five_minutes_before_match`
- `20261129135430_explicit_deny_direct_room_credential_access`
- `20261129145419_secure_team_creation_and_invites`
- `20261129145810_set_tdm_team_roster_to_four`
- `20261129151259_admin_tournament_registration_system`
- `20261129151611_allow_registration_reentry_after_cancel`
- `20261129151716_capacity_status_and_start_requirements`
- `20261129151820_admin_results_and_leaderboard`
- `20261129151859_award_team_points_and_unique_leaderboard`
- `20261129152046_capacity_status_and_start_requirements`
- `20261129152158_team_roster_management`
- `20261129152046_capacity_status_and_start_requirements`

**Migration history note:** The original SQL source files for the first six applied migrations are not present in this repository. The latest incremental migration `supabase/migrations/20261129145419_secure_team_creation_and_invites.sql` is version-controlled. Do not fabricate or replay guessed historical migrations against the live database. Before further structural changes, reconstruct and review a verified baseline/snapshot from the live catalog and document a clean migration workflow.

## Generated types

`src/lib/database.types.ts` is generated from the live Supabase schema. Regenerate it after approved schema changes and commit the resulting file. These types describe the API schema; they are not a replacement for SQL migrations, RLS tests, or security review.

## Security guardrails

- Never commit service-role or secret keys.
- Keep financial writes server-side; clients must not write payment, wallet, points, result, or audit records directly.
- Do not expose tournament room credentials except through the authorized reveal RPC.
- Test RLS and function authorization with multiple identities before launch.
## Admin + tournament registration (2026-11-29)

Migration `20261129151259_admin_tournament_registration_system` adds:
- `app_admins` allow-list (RLS enabled; direct client access revoked).
- `is_app_admin()` server-side authorization.
- Admin-only tournament draft creation/status changes/room credential updates and audit records.
- Atomic `register_for_tournament` RPC with profile validation, captain/full-roster checks, slot locking, duplicate checks and price taken from the database.
- `get_my_registrations` and `cancel_my_registration`.

### First admin bootstrap (manual, owner-only)
There is deliberately no public admin self-claim or email-based client privilege. After the owner creates their account, copy their authenticated UUID from Supabase Auth users and run this one-time SQL in the project's Supabase SQL Editor (owner-level access):

```sql
insert into public.app_admins(user_id)
values ('YOUR_AUTH_USER_UUID'::uuid)
on conflict (user_id) do nothing;
```

Never expose an admin bootstrap SQL endpoint in the public app. Remove any admin row by deleting that UUID from `public.app_admins` using owner-level access.

### Registration/payment boundary
Free tournaments are confirmed by the server RPC. Paid tournament entries are saved as `pending`; no payment is accepted or confirmed here. Payment gateway/webhook verification, refunds and financial reconciliation remain unimplemented and must be completed before money is collected.


Migration `20261129151716_capacity_status_and_start_requirements` automatically marks tournaments full when their active registration count reaches the cap and reopens a full tournament when a cancellation frees a slot. Starting a live match is blocked unless minimum confirmed registrations are present and all pending payments are resolved.

### Results and leaderboard
Admin result submission requires a confirmed registration and a live/completed tournament. It stores placement, kills, points and prize as verified records; it does not execute cash payouts. Points are added to the player's ledger, or every accepted team member for a team registration. Public leaderboard shows gaming name and aggregated points only. Results are currently immutable through the admin UI; corrections require a controlled owner-level process until a correction workflow is added.

Migration `20261129151912_capacity_trigger_return_safe` uses explicit trigger operation handling in the capacity synchronization trigger.

Migration `20261129152046_capacity_status_and_start_requirements` corrects the trigger function to use explicit trigger event handling.

Migration `20261129152158_team_roster_management` adds secure leave/remove/transfer-captain RPCs. Team rosters are frozen while active registrations exist to prevent match roster tampering.
