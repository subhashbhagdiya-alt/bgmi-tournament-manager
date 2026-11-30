# BGMI Arena — Tournament Platform

A responsive BGMI tournament website and installable Android/PWA app with Supabase-backed player accounts, teams, registration, tournament management, verified results, points, notifications and support.

## Platforms
- Website: **not publicly deployed yet**. Vercel deployment is intentionally paused while testing is pending.
- PWA: use browser Install / Add to Home Screen on supported mobile browsers after the public deployment is enabled.
- Android: Capacitor wrapper configured; manual GitHub Actions workflow creates a debug APK artifact (not release-signed).

## Implemented modules
- Email signup/login, password recovery (email link → authenticated password update), and private BGMI profile (Gaming UID + Gaming Name)
- Duo, Squad and TDM teams: invite codes, captain rotation, leave/remove/transfer, roster lock during active entries
- Tournament browsing from database; Solo/Duo/Squad/TDM modes
- Map/prize charts for Livik, Erangel, Miramar; TDM uses TDM map
- Admin allow-list, draft creation/edit (rules and prize JSON), publish, live/completed/cancelled states, room ID/password management
- Registration RPC validates profiles, team captain, roster completion, duplicate entries, map/mode, registration windows and capacity
- Free entries confirm; paid entries stay pending (no payment processing)
- Room credentials unlock through authorized RPC at match start minus five minutes
- Match result verification by admin; points credited to Solo players or all accepted team members
- Public points leaderboard and player result history
- In-app notifications for registrations, tournament status, room schedule and results
- Player support tickets with admin replies
- Public privacy notice and community rules/terms pages

## Security
- Admin is an owner-controlled database allow-list. No self-admin endpoint.
- Client direct writes to registrations, points, wallet, payments, match results, audit and room credentials are restricted.
- Mutations go through authorization-checked RPCs; RLS protects user data.
- Invite codes are random and stored as hashes.
- Team roster changes are blocked during active tournament registration.
- Baseline response security headers configured in `vercel.json`; CSP is intentionally not added until auth/font/connect requirements are verified.
- Never commit Supabase service-role or secret keys.

## Development
```bash
npm install
npm run dev
```

Build:
```bash
npm run build
npm run preview
```

## Builds and checks
- GitHub Actions CI runs a production build and high-severity npm audit gate on relevant pushes to `main`; it can also be started manually. `package-lock.json` is committed and CI uses `npm ci`. Node unit tests are included (`npm test`); current suite covers prize calculations only. Full integration/security tests are still pending.
- GitHub → Actions → **Build Web App** → Run workflow runs unit tests, builds/downloads the static website artifact.
- For Android, run **Build Android APK**. Both artifact workflows are manual-only to conserve free CI minutes. Artifacts are retained for 14 days.
- CI and artifact workflows use Node.js 22. The Android workflow creates a debug APK only; Play Store release requires signing and release configuration.

## Free-service controls
- Vercel Hobby / Free. Git deployments are temporarily skipped using Ignore Build Step (`exit 0`) to avoid unintended deployment and conserve Free build usage; clear it only at final launch.
- Deployment protection/SSO is currently enabled. Verify public access through the final custom domain before launch.
- Android APK build is manual-only to conserve GitHub Actions minutes.
- Supabase is on the Free plan; no billing is enabled.

## Final test plan
See [TEST_PLAN.md](./TEST_PLAN.md). Build, functional and security tests are **not yet verified**.

## Points redemption
- Solo 100 points, Duo 200 points, Squad 400 points redeem for a mode-bound free-entry coupon.
- Coupons expire in 90 days, are single-use, and are applied only to matching events; TDM excluded.
- Points are debited through an append-only ledger and registration is confirmed at ₹0 when a coupon is used.

## Pending before launch
- Full functional, security, abuse and mobile testing
- Automated unit/integration and functional testing; CI currently checks build and dependency audit only
- Admin account bootstrap after the owner's account exists (owner-only SQL; see `docs/RELEASE_CHECKLIST.md`)
- Supabase Auth recovery Site URL / redirect allowlist configuration
- Verified clean-schema restore baseline; historical first six migration sources are missing
- Public-domain/deployment protection check and final Vercel deployment
- Android debug APK build/install check; signed release is not prepared
- Payments, refunds, payouts, reconciliation and legal/provider review remain disabled/pending
