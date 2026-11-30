# BGMI Arena — Project Status

Last reviewed: 2026-11-30

## Architecture
- GitHub repository is the source of truth: https://github.com/subhashbhagdiya-alt/bgmi-tournament-manager
- Frontend: React + Vite; PWA/service-worker and Capacitor Android wrapper.
- Hosting: Vercel Hobby/Free linked to GitHub main; deployment intentionally paused with Ignore Build Step `exit 0`.
- Auth/data: Supabase Free, Mumbai region, project `ztveuftgtgmaallxnabo`.

## Verified infrastructure
- [x] Supabase reports `ACTIVE_HEALTHY`; organization plan is Free.
- [x] Catalog recheck: 16 public tables; all 16 have RLS enabled.
- [x] 42 recorded database migrations applied (including audit/performance follow-up).
- [x] All 16 public tables currently have zero rows (fresh/empty app data).
- [x] Direct table grants checked: sensitive financial, result, audit, room credential and admin tables have no direct anon/authenticated write grants. Public table SELECT is limited to tournaments; scoped user reads and profile/game-profile writes are granted as designed.
- [x] Vercel project exists and is linked to GitHub.
- [x] Environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` exist in Production, Preview and Development; values were not exposed in this audit.
- [x] Vercel Node runtime aligned to 22.x to match GitHub workflows.
- [x] Baseline response headers committed in `vercel.json`; still need to verify on a deployment.
- [x] Vercel deployment is paused/ignored; recent production deployments are CANCELED. No successful current production deployment.
- [x] Vercel SSO/deployment protection is enabled; verify public access via final custom domain before launch.
- [x] CI build workflow runs on relevant pushes to main and can be manually triggered. Latest workflow run verified clean `npm ci`, production build and audit.
- [x] Baseline security response headers added in `vercel.json` (CSP intentionally deferred until verified).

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
- `SECURITY.md` vulnerability reporting/security requirements.
- Dependabot weekly npm and GitHub Actions update checks.

## Audit observations
- [x] Critical direct table grants reviewed and appear restricted.
- [x] Catalog check: 41 public SECURITY DEFINER functions all set an empty `search_path`.
- [x] Catalog check: only 2 public/anon-executable RPCs are exposed (`get_public_leaderboard`, `get_tournament_capacity`); other RPCs are not anon-executable.
- [x] Selected privileged RPC definitions reviewed: admin RPCs call `is_app_admin()`; user RPCs check auth/ownership.
- [x] SQL negative test: simulated authenticated UUID `11111111-1111-1111-1111-111111111111` resolved via `auth.uid()`, `is_app_admin()` returned false, and admin audit RPC returned 0 rows; transaction rolled back, no writes.
- [ ] Broader authorization/negative tests are still required; SQL simulation is not a substitute for live API/JWT tests.
- [ ] Supabase Security Advisor: 2 anonymous SECURITY DEFINER warnings (public read-only leaderboard/capacity endpoints); 34 authenticated SECURITY DEFINER warnings (intentional RPC entry points, must test authorization); 1 INFO (RLS enabled on `app_admins` without policies, expected deny-by-default).
- [x] Performance audit fix migration applied: added 13 FK indexes and changed coupon-owner RLS to initplan-safe `(select auth.uid())`; recheck cleared both warnings.
- [ ] Advisor now reports 22 unused indexes. Project tables are empty, so usage stats are not meaningful yet; do not drop without workload evidence.
- [x] Supabase Health Advisor currently returns no findings.
- [x] `package-lock.json` committed; CI, web and Android workflows use reproducible `npm ci` installs.
- [x] Vite upgraded from vulnerable 5.4.21 to 6.4.6; latest verified `npm audit` found 0 vulnerabilities. Dependabot weekly update checks configured.
- [x] CI run on commit `4f7e5c2` passed clean `npm ci`, production build and `npm audit` (0 vulnerabilities).
- [x] First automated test suite added: 6 Node unit tests covering map/minimum rules, team sizes, prize collections, team-total/player splits and no-negative-balance conditions.
- [ ] Functional integration and authorization tests remain pending.


## Development changes in this pass
- [x] Completed password recovery callback and password update form.
- [x] Recovery modal remounts reliably on auth recovery event.
- [x] Added point/coupon terms and privacy disclosure.
- [x] Added release/owner checklist for admin bootstrap, Auth redirects, Vercel and schema restoration.
- [x] Paused Vercel deployment/builds to avoid accidental production publishing and Free build usage.
- [x] CI build/audit gate passed on the latest workflow code commit; Vite 6.4.6 and npm audit 0 vulnerabilities.
- [x] CI now runs `npm test` before build; latest run passed 6/6 unit tests, build and audit.
- [x] Manual web and Android artifact workflows also run `npm test` before build.
- [x] Updated CI workflow to run on relevant main-branch changes.
- [x] Added weekly Dependabot checks.
- [x] Added baseline Vercel response security headers.
- [x] Aligned Vercel Node runtime with CI Node 22.
- [x] Corrected README to stop claiming the old/stale deployment is current.

## Remaining blockers / release work
- [ ] Set Supabase Auth Site URL and exact redirect allowlist after final public domain is assigned.
- [ ] Admin allow-list currently has 0 entries. Owner must create/verify their account and bootstrap admin using owner-only SQL; account UUID is not yet known.
- [ ] Restore-ready database baseline: first six historical migration sources were never committed. Export and validate a baseline on a separate disposable project/branch; never reset production.
- [x] Build passed after JSX fix on commit `7016e37`.
- [x] Vite 6.4.6 build passed and `npm audit` returned 0 vulnerabilities.
- [x] Latest CI run on `a13368b` verified clean `npm ci`, Vite build and audit gate (0 vulnerabilities).
- [ ] Run the manual web artifact and Android APK workflows; install/test APK.
- [x] Added pure prize-plan unit tests (6 tests).
- [ ] Expand unit tests to registration eligibility, points/coupon calculations, TDM results and input validation; add DB/RPC authorization tests and execute functional test plan.
- [ ] Security/abuse testing, RLS/RPC negative tests and XSS/SQL injection review. Dependency audit is currently clean.
- [x] FK-index and auth/RLS optimization advisor items resolved by the additive migration; retain unused indexes pending real workload.
- [ ] Build web artifact and Android debug APK; install and test on device.
- [ ] Final Vercel deployment, custom domain and public-access/protection verification.
- [ ] Paid payments, refunds, payouts and reconciliation are not implemented and remain disabled; only add after legal/provider review and separate approval.

## Branch note
- `feature/working-app-upgrade` is diverged and 264 commits behind main; its three ahead commits contain old demo/prototype code and tests, not a safe merge candidate. Do not merge wholesale.

## Links
- [Release Checklist](./RELEASE_CHECKLIST.md)
- [Test Plan](../TEST_PLAN.md)
- [Supabase schema notes](../supabase/SCHEMA_STATUS.md)

**Do not mark testing/build/deployment as passed until actual current-code runs are recorded.**
