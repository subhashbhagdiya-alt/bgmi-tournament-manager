# BGMI Arena — Tournament Platform

A responsive BGMI tournament website and installable Android/PWA app with Supabase-backed player accounts, teams, registration, tournament management, verified results, points, notifications and support.

## Platforms
- Website: https://bgmi-tournament-manager.vercel.app
- PWA: use browser Install / Add to Home Screen on supported mobile browsers
- Android: Capacitor wrapper configured; manual GitHub Actions workflow creates a debug APK artifact (not release-signed)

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

## Builds
GitHub → Actions → **Build Web App** → Run workflow to build/download the static website artifact. CI build is also manual-only to conserve free Actions minutes. For the Android APK, run **Build Android APK**. Both workflows are manual-only to conserve free CI minutes. Artifact retention is 14 days. CI builds a debug APK only; Play Store release requires signing and release configuration.

## Free-service controls
- Vercel Git deployments are temporarily paused on the new project using Ignore Build Step (`exit 0`) to avoid unintended deployment and conserve Free build usage; clear this setting only at final launch. The existing production deployment remains available but does not contain the latest code until final deployment is re-enabled.
- Android APK build is manual-only to conserve GitHub Actions minutes.
- Supabase is on the Free plan; no billing is enabled.

## Final test plan
See [TEST_PLAN.md](./TEST_PLAN.md). Tests are intentionally not run until development is complete.

## Implemented points redemption
- Solo 100 points, Duo 200 points, Squad 400 points redeem for a mode-bound free-entry coupon.
- Coupons expire in 90 days, are single-use, and are applied only to matching events; TDM excluded.
- Points are debited through an append-only ledger and registration is confirmed at ₹0 when a coupon is used.

## Pending before launch
- Full functional, security, abuse and mobile testing (deferred until remaining development is complete)
- Admin account bootstrap after the owner's account exists (owner-only SQL; see `docs/RELEASE_CHECKLIST.md`)
- Supabase Auth recovery Site URL / redirect allowlist configuration
- Verified clean-schema restore baseline; historical first six migration sources are missing
- Validate point redemption rules and coupon eligibility in final tests (policy is documented in `public/terms.html`)
- Payment gateway/webhook verification, refunds, payout and financial reconciliation
- Anti-cheat/fraud handling, complaints escalation and legal/game-publisher review
- Final website deployment and release-signed Android build

Paid tournaments are not enabled for real-money collection.

Owner setup, Auth recovery redirect settings, Vercel release controls, points policy and schema-reconstruction steps: [Release Checklist](./docs/RELEASE_CHECKLIST.md).
