# Supabase schema and migrations

## Live database
Project: `ztveuftgtgmaallxnabo` (Mumbai region). Applied migrations:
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
- `20261129152046_capacity_trigger_return_safe`
- `20261129152158_team_roster_management`
- `20261129152257_in_app_notifications`
- `20261129152504_registration_and_room_notifications`
- `20261129152615_player_results_view`
- `20261129152723_public_tournament_capacity_counts`
- `20261129152824_support_ticket_system`
- `20261129152955_team_member_registration_visibility`
- `20261129153149_admin_draft_tournament_edit`
- `20261129153330_tdm_result_rules_enforcement`
- `20261129153505_restrict_admin_status_transitions`
- `20261129153629_revoke_excess_notification_ticket_grants`
- `20261129153748_admin_registration_roster_view`
- `20261129153847_transfer_captain_registration_ownership`
- `20261129153935_room_and_open_status_guards`
- `20261129154036_team_join_notifications`
- `20261129154119_gaming_profile_integrity_constraints`
- `20261129154213_admin_result_correction_workflow`
- `20261129154228_repeated_result_correction_ledger_fix`
- `20261129154547_support_ticket_rate_limit`
- `20261129154556_support_ticket_insert_argument_fix`
- `20261129154704_tdm_tournament_minimum_two_teams`
- `20261129154903_points_free_entry_coupons_and_registration`
- `20261129154953_free_entry_coupon_reference_and_registration_rpc_cleanup`
- `20261129155242_admin_audit_log_view_rpc`
- `20261129155442_revoke_direct_trigger_function_execution`
- `20261129155538_player_points_history_rpc`
- `20261129160600_support_privacy_category`
- `20261130022105_audit_missing_fk_indexes_and_rls_initplan`

The original SQL files for the first six applied migrations are absent from this repository. All tracked migration versions/names now match their applied records. Do not recreate or replay guessed historical migrations. Review live catalog state before structural changes and keep all new incremental migrations versioned.

The 2026-11-30 audit migration added indexes for 13 foreign-key columns and changed the free-entry coupon owner policy to use `(select auth.uid())`. The performance advisor no longer reports unindexed foreign keys or the auth/RLS initplan finding; it currently reports unused indexes, which should not be removed before meaningful workload data exists.

See [SCHEMA_STATUS.md](./SCHEMA_STATUS.md) for a live catalog inventory and security-advisor snapshot. It is documentation, not a database restore.

## Security rules
- Never commit service-role keys.
- Financial writes must stay server-side; clients cannot write wallet, payment, points, results, or audit data.
- Room credentials are only delivered through the authorized reveal RPC.
- Admin membership is an owner-controlled allow-list; no self-claim from frontend.

## Authentication recovery

Password reset email redirects to the current app origin. Configure the Supabase Auth Site URL and exact redirect allowlist before release; see `docs/RELEASE_CHECKLIST.md`. The frontend handles the `PASSWORD_RECOVERY` event and calls `auth.updateUser` after confirming both password fields.

## Admin bootstrap
After the owner creates their account, use the account UUID from Supabase Auth and execute this one-time SQL in Supabase SQL Editor using owner access:
```sql
insert into public.app_admins(user_id)
values ('YOUR_AUTH_USER_UUID'::uuid)
on conflict (user_id) do nothing;
```
Never expose this through the public app. Remove an admin with an owner-level delete from `public.app_admins`.

## Tournament creation and registration
- Admin-only draft creation, status changes, room credential management and audit logging.
- Registration RPC validates player profiles, captain ownership, complete team roster, tournament status, dates, duplicate entries and capacity.
- Free entries confirm on registration. Paid entries remain `pending` until payment verification is implemented.
- Capacity status automatically changes to `full` and returns to `open` after a cancellation. A tournament cannot go live without minimum confirmed entries or while payments are pending.

## Teams
Team management RPCs create/join with invite-code hashes, rotate invites, leave teams, remove members and transfer captaincy. Active tournament registration freezes roster edits.

## Results and points
Admin result submission requires confirmed registrations and live/completed tournaments. Placement, kills, points and prize amounts are stored as verified records. Point awards go to Solo players or each accepted member of the team. Leaderboard returns gaming names and per-account totals only. Admin result corrections append reversals and re-awards to the points ledger; each correction is audited and notifications are sent.

## Notifications
User-scoped notifications are created for registrations, tournament status changes and verified results. Clients may read their own notifications and mark them read via an ownership-checked RPC; direct writes are revoked.

## Generated types
`src/lib/database.types.ts` is generated from the live schema. Regenerate after approved schema changes. Types do not replace migration review, authorization review or full testing.

## Not ready for real-money launch
Payment gateway/webhook verification, refunds, financial reconciliation, payouts, legal review, points redemption policy and anti-fraud workflows remain pending. No real payments are enabled.

Migration `20261129152504_registration_and_room_notifications` also notifies roster members when registrations change status and when room credentials are scheduled. The notification includes the server-defined reveal time, not the room password.

Migration `20261129152615_player_results_view` allows a player or accepted team member to read their own verified result records through a scoped RPC.

Migration `20261129152723_public_tournament_capacity_counts` exposes aggregate tournament slot counts only, not player identities, for public listing progress.

Migration `20261129152955_team_member_registration_visibility` shows team registrations to accepted roster members so they can see status and request room credentials. Only captains can cancel team entries.

Migration `20261129153149_admin_draft_tournament_edit` allows administrators to edit tournament details only while the tournament is still in draft status.

Migration `20261129153505_restrict_admin_status_transitions` enforces explicit tournament lifecycle transitions and allows registration lock only from open/full status.

Migration `20261129153629_revoke_excess_notification_ticket_grants` removes excess default table privileges (including TRUNCATE/TRIGGER/REFERENCES) from anon/authenticated on notification and support tables; authenticated users retain SELECT only under own-row RLS.

Migration `20261129153748_admin_registration_roster_view` returns gaming UID/name and roster details only through an admin-authorized registration listing RPC for verification.

Migration `20261129153847_transfer_captain_registration_ownership` moves the captain field on active team registrations together with the team ownership transfer so the new captain retains registration-management rights.

Migration `20261129153935_room_and_open_status_guards` ensures reopening a full tournament returns it to full when its slots remain occupied and prevents room credential edits on finalized tournaments.

Migration `20261129154036_team_join_notifications` notifies captains and other roster members when someone joins a team.

Migration `20261129154119_gaming_profile_integrity_constraints` enforces UID format, IGN length and unique gaming UID per game at the database layer (not only in UI).

Migrations `20261129154213_admin_result_correction_workflow` and `20261129154228_repeated_result_correction_ledger_fix` allow admin result corrections with append-only points reversals and re-awards, including repeated corrections, while preserving audit logs and notifications.

Result correction RPC reverses the net points from previous result versions and appends corrected awards, so repeated edits reconcile the append-only ledger rather than overwriting points history.

Migrations `20261129154547_support_ticket_rate_limit` and `20261129154556_support_ticket_insert_argument_fix` add per-account ticket submission rate limiting (5/hour) and correct the category argument insertion.

Migrations `20261129154903_points_free_entry_coupons_and_registration` and `20261129154953_free_entry_coupon_reference_and_registration_rpc_cleanup` implement free-entry coupons and secure coupon registration.\n\nMigration `20261129155242_admin_audit_log_view_rpc`\n\nMigration `20261129154704_tdm_tournament_minimum_two_teams` prevents creating TDM events with fewer than two 4-player teams.

Points redemption thresholds: Solo 100, Duo 200, Squad 400. A coupon is user-bound, mode-bound, expires after 90 days, can only be used once, and grants a confirmed zero-fee registration on a matching event. TDM is excluded. Points are deducted in an append-only ledger and redemption is audited. Cancellation does not automatically refund points/coupon. These workflows are implemented but remain untested.

Admin audit viewer RPC `admin_list_audit_logs` exposes the latest 100 audit events only to app-admin accounts, read-only, for review.

Migration `20261129155442_revoke_direct_trigger_function_execution` revokes direct API execution of trigger-only notification/capacity functions. Triggers continue to invoke them automatically.

Player points history RPC `get_my_points_history` returns only the caller's latest 50 ledger entries.
