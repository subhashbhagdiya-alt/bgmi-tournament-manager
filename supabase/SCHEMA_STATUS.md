# Live schema snapshot notes

> Catalog inventory initially captured 2026-11-29; advisor recheck 2026-11-30 from the active Supabase project. This is documentation only, not a restore-ready SQL dump. It intentionally excludes live user rows, auth data, room credentials, secrets and payment records.

## Catalog inventory at snapshot
- 16 public tables
- 123 public table columns
- 93 constraints
- 19 RLS policies
- 8 non-internal triggers
- 41 public functions
- All catalogued SECURITY DEFINER functions had an empty `search_path` configuration.

## Tables
| Table | Purpose |
|---|---|
| `app_admins` | Owner-controlled admin allow-list; no direct client policies |
| `audit_logs` | Append-only audit records; direct client access blocked |
| `free_entry_coupons` | User-owned mode-bound redemption coupons |
| `match_results` | Verified results and prize/points record |
| `notifications` | Per-user notifications |
| `payment_transactions` | Payment provider transaction tracking (not active) |
| `player_game_profiles` | BGMI UID + IGN |
| `points_ledger` | Append-only points balance source |
| `profiles` | Account display profile |
| `registrations` | Tournament entry records |
| `support_tickets` | Player support/dispute requests |
| `team_members` | Membership/captain roster |
| `teams` | Teams and hashed invite codes |
| `tournament_room_credentials` | Private room ID/password and reveal timing |
| `tournaments` | Event setup, rules, schedule, prize JSON and status |
| `wallet_ledger` | Financial ledger schema; no live money movement |

## Enum types
- `payment_status`: created, pending, verified, failed, refunded, partially_refunded
- `registration_status`: pending, confirmed, waitlisted, cancelled, refunded
- `team_member_status`: invited, accepted, declined, removed
- `tournament_map`: livik, erangel, miramar, tdm
- `tournament_mode`: solo, duo, squad, tdm
- `tournament_status`: draft, open, full, locked, live, completed, cancelled

## RLS policy summary
- Admin list, audit logs and room credentials have no client-readable policy (explicit deny on audit/room credentials).
- User profile, gaming profile, memberships, registration, notifications, payments, support tickets, points and wallet records are owner-scoped.
- Team and roster details are returned through ownership-checked RPCs for accepted members/captains.
- Coupons are readable by their owner only.
- Published tournament rows are public; draft rows are hidden.
- Public leaderboard and tournament capacity RPCs are intentional public read-only endpoints.

## Privileged RPC notes
SECURITY DEFINER functions are API entry points. Admin functions check the allow-list; user functions check auth/ownership. Trigger-only functions had direct EXECUTE revoked. All SECURITY DEFINER functions use empty search_path to reduce object-shadowing risk.

Supabase Security Advisor recheck 2026-11-30 reports two anonymous SECURITY DEFINER read endpoints (`get_public_leaderboard`, `get_tournament_capacity`) and 34 authenticated SECURITY DEFINER RPCs. Catalog privilege check confirms only `get_public_leaderboard` and `get_tournament_capacity` are executable by `anon`. A separate catalog check confirms all 41 SECURITY DEFINER functions use empty `search_path`. These are intended API entry points; selected admin/user functions were inspected and include allow-list/auth/ownership checks, but negative authorization tests remain mandatory. It also reports one INFO finding for `app_admins` RLS with no policy (intentional deny-by-default).

Performance audit migration `20261130022105_audit_missing_fk_indexes_and_rls_initplan` added indexes for 13 FK columns and optimized the coupon owner RLS predicate. The current Performance Advisor no longer reports unindexed FKs or the auth/RLS initplan. It reports 22 unused indexes; because the project has no workload data, do not remove them yet.

## Migration reproducibility
The first six migrations were applied before their SQL sources were tracked. See `supabase/README.md`. Do not create replacement files with guessed timestamps or SQL. A clean-project bootstrap/reconstruction remains a separate task; this snapshot is a catalog guide, not a deployable baseline.
