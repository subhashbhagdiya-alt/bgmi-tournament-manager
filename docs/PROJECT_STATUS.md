# BGMI Arena — Project Status

Last reviewed: 2026-11-30

## Architecture
- GitHub repository is the source of truth: https://github.com/subhashbhagdiya-alt/bgmi-tournament-manager
- Frontend: React + Vite; PWA/service-worker and Capacitor Android wrapper.
- Hosting: Vercel Free linked to GitHub main; deployment intentionally paused with Ignore Build Step `exit 0`.
- Auth/data: Supabase Free, Mumbai region, project `ztveuftgtgmaallxnabo`.

## Verified infrastructure
- [x] Supabase reports `ACTIVE_HEALTHY`.
- [x] 16 public tables; all listed tables have RLS enabled.
- [x] 40 recorded database migrations applied.
- [x] Vercel project exists and is linked to GitHub.
- [x] Environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` exist in Production, Preview and Development.
- [x] No Vercel deployments or domains on the new project yet; deployment remains paused.
- [x] GitHub CI build workflow is manual-only to conserve free Actions usage.

## Implemented
- Auth: email signup/signin/signout/session, password-reset email, PASSWORD_RECOVERY handler, confirm-new-password UI and Supabase updateUser call.
- Profiles: gaming UID/name, validation.
- Teams: Duo/Squad/TDM creation/join, hashed invite, rotation, captain change, roster limits and registration lock.
- Tournament browsing, map/mode filters, admin draft/configuration/lifecycle, room credential protection and timed reveal.
- Registration: solo and captain-team, profile/roster/window/capacity/duplicate checks, free confirmed entries, paid entries pending only.
- Results, admin verification/correction, points ledger, leaderboard, results history.
- TDM winner cash-prize record/loser points-only enforcement.
- Points redemption: Solo 100, Duo 200, Squad 400; mode-bound one-use coupons, 90-day expiry; TDM excluded.
- Notifications, support/privacy requests, admin replies and audit-log view.
- Privacy notice and community rules/terms.

## Development changes in this pass
- [x] Completed password recovery callback and password update form.
- [x] Recovery modal remounts reliably on auth recovery event.
- [x] Added point/coupon terms and privacy disclosure.
- [x] Added release/owner checklist for admin bootstrap, Auth redirects, Vercel and schema restoration.
- [x] Paused Vercel deployment/builds to avoid accidental production publishing and Free build usage.

## Remaining blockers / release work
- [ ] Set Supabase Auth Site URL and exact redirect allowlist after the final domain is assigned.
- [ ] Owner creates account, verifies email and bootstraps admin using owner-only SQL; account UUID is not yet known.
- [ ] Restore-ready database baseline: the first six historical migration sources were never committed. A catalog inventory is not a restore dump. Export and validate a baseline on a separate disposable project/branch; never reset production.
- [ ] Re-run production build after JSX fix commit `3a3e081`; the latest recorded CI build before the fix failed in `src/main.jsx` (Admin Console extra closing `</div>`), now corrected but not yet re-verified.
- [ ] Functional tests (multi-user, registration, team, results, coupons, room access, support).
- [ ] Security/abuse testing and dependency review.
- [ ] Build web and Android debug APK; install and test the APK.
- [ ] Final Vercel deployment, domain and public-access/protection verification.
- [ ] Paid payments, refunds, payouts and reconciliation are not implemented and remain disabled; only add after legal/provider review and separate approval.

## Links
- [Release Checklist](./RELEASE_CHECKLIST.md)
- [Test Plan](../TEST_PLAN.md)
- [Supabase schema notes](../supabase/SCHEMA_STATUS.md)

**Do not mark testing/build/deployment as passed until actual current-code runs are recorded.**
