# Final test plan (not yet executed)

Automated tests are started. Latest CI on `f4d1617` passed 6/6 prize-plan unit tests, clean install, production build and npm audit (0 vulnerabilities). Integration, authorization and device tests remain pending.

## Accounts and profiles
- [ ] Sign up, email verification, sign in, sign out, expired session
- [ ] Password reset email send, expiry, redirect allow-list, PASSWORD_RECOVERY callback, confirmation mismatch, and updateUser recovery flow
- [ ] Profile save and reload
- [ ] UID format/length and IGN length validation
- [ ] Duplicate BGMI UID blocked across accounts
- [ ] Direct profile write attempts cannot change role/admin fields

## Teams
- [ ] Create Duo/Squad/TDM team; verify sizes/capacity
- [ ] Valid/invalid/expired/rotated invite codes
- [ ] Duplicate same-mode membership restrictions
- [ ] Captain transfer; new captain can manage active registration
- [ ] Leave/remove controls and roster freeze while registration active
- [ ] Team join notifications

## Tournament
- [ ] Admin draft create/edit, prize JSON and rules JSON parse/validation, publish, lock, reopen, start, complete, cancel
- [ ] Player sees event prizes and rules without unsafe rendering
- [x] Automated map/minimum and fee/prize calculation unit tests (6 passing; scope is prize plans only).
- [ ] Map/mode/size/minimum rules and prize JSON
- [ ] Registration deadline shown as closed in UI and server RPC rejects after deadline
- [ ] Open/full status synchronization after registration/cancellation
- [ ] Slot count and concurrency/race test
- [ ] Solo registration; complete team registration
- [ ] Incomplete team/profile, wrong mode, non-captain, duplicate and closed registration blocked
- [ ] Points history is private to owner, paginated/limited to latest 50
- [ ] Redeem Solo 100 / Duo 200 / Squad 400 points, check balance decrement
- [ ] Coupon ownership/mode/expiry/single-use validation and double-spend race
- [ ] Coupon applied to matching tournament, zero-fee confirmed registration
- [ ] TDM coupon redemption rejected
- [ ] Cancel redeemed-coupon registration; verify documented no-refund policy
- [ ] Free registration confirmed
- [ ] Paid registration remains pending and tournament cannot start while pending

## Room credentials
- [ ] Direct table access denied
- [ ] Unauthorized/unregistered user denied
- [ ] Registered captain and accepted team member denied before cutoff
- [ ] Access opens exactly at scheduled start minus five minutes
- [ ] Cancelled/completed tournament credentials not editable
- [ ] No room password in notifications/logs

## Results and points
- [ ] Admin-only verified results
- [ ] Duplicate result prevented
- [ ] Placement/kill/prize validation
- [ ] TDM winner prize-only and losing team points-only enforcement
- [ ] Points awarded to each accepted team member
- [ ] Leaderboard only reveals gaming name and points
- [ ] My Results privacy
- [ ] Correct result multiple times; point reversal/re-award balances
- [ ] Audit records and correction notifications

## Notifications and support
- [ ] User reads only own notifications/tickets
- [ ] Direct notification/support write/truncate privileges denied
- [ ] Mark-read ownership enforcement
- [ ] Registration, tournament, team, room, result notification recipients correct
- [ ] Support registration ownership validation and 5/hour rate limit
- [ ] Admin reply notifications; only admin can reply

## Security
- [ ] Anonymous and cross-user RLS denial across all private tables
- [ ] No direct client writes to registrations, results, points, wallet, payments, room credentials, audit or admin allow-list
- [ ] RPC execute privileges and auth checks
- [ ] Admin audit view returns only latest 100 and only for allow-listed admin
- [ ] Audit RPC denied to anon and non-admin; no direct table access
- [ ] Admin bootstrap only via owner SQL
- [ ] Invite hash secrecy, rotation and entropy
- [ ] SQL injection, XSS, input length, concurrency and abuse tests
- [x] Security Advisor reviewed: intended public read RPCs, authenticated SECURITY DEFINER entry points and deny-by-default admin table; still needs negative authorization tests.
- [x] Dependency audit gate passed (0 vulnerabilities).

## Web/mobile
- [ ] Responsive Android/iOS/mobile/tablet/desktop UI
- [ ] Install PWA; offline shell; reconnect behavior
- [ ] Web build workflow artifact
- [ ] Android APK workflow test/build; install and test login/navigation and app icon
- [ ] Room details on native app
- [ ] Accessibility, loading/error states and browser compatibility

## Database reproducibility
- [ ] Reconstruct a clean-project bootstrap from verified live catalog (tables, enums, constraints, policies, indexes, grants, functions, triggers)
- [ ] Bootstrap on a separate disposable Supabase project; replay incremental migrations and compare catalog

## Privacy and account requests
- [ ] Password recovery callback opens recovery UI even if auth modal was already open
- [ ] Privacy ticket category can be submitted by signed-in user
- [ ] Privacy tickets remain owner-scoped and admin-visible only
- [ ] Admin reply/resolution for access, correction and deletion request
- [ ] Privacy notice accurately explains manual review and retention

## Infrastructure / build checks
- [x] CI workflow triggered on main; latest run passed `npm ci`, 6/6 Node tests, production build and npm audit (0 vulnerabilities) on Vite 6.4.6.
- [x] `package-lock.json` committed; CI, web-artifact and Android workflows use `npm ci`.
- [x] Build succeeds with Node 22 from a clean reproducible install.
- [ ] Run web artifact workflow and verify generated files.
- [ ] Web artifact workflow tests and builds, and artifact contains required dist files.
- [ ] Dependabot future npm and GitHub Actions update PRs are reviewed.
- [ ] Verify Vercel security headers on deployment (CSP deferred until reviewed).
- [ ] Confirm final public domain is not blocked by SSO/deployment protection.
- [ ] Dependency audit has no unresolved high/critical issues.
- [ ] Review Supabase Security Advisor: intentional public RPCs only; all authenticated privileged RPCs deny non-admin/unauthorized callers.
- [x] Performance Advisor no longer reports missing FK indexes or RLS initplan; 22 unused indexes remain, do not drop without workload evidence.
- [ ] Verify map prize charts calculate positive remaining collection and match documented fee/minimum assumptions; TDM fee/prize model must be finalized.

## Release readiness
- [ ] Legal/game-publisher/payment-provider review
- [ ] Point redemption policy finalized and implemented
- [ ] Payment/webhook, refund, reconciliation and payout system (only if approved)
- [ ] Admin bootstrap completed
- [ ] Final deployment and signed APK
