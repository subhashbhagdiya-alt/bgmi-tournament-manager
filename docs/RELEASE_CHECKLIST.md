# Release & owner setup checklist

This document is an operator checklist. Do not treat any unchecked item as completed.

## Owner admin bootstrap (one-time)
1. Create the owner account through the app and complete email verification.
2. In Supabase Dashboard → Authentication → Users, copy the owner user's UUID.
3. Open SQL Editor and run this statement with project-owner privileges, replacing the placeholder with the exact UUID:
   ```sql
   insert into public.app_admins(user_id)
   values ('OWNER_AUTH_USER_UUID'::uuid)
   on conflict (user_id) do nothing;
   ```
4. Sign out/in and open Admin. Never add an admin-claim button or expose this SQL to the client.
5. To revoke an admin, owner deletes that row from `public.app_admins`. Record this action outside the public app.

## Authentication / password recovery
- Supabase Authentication → URL Configuration: set Site URL to the final production origin.
- Add exact redirect allowlist entries for the production origin and local development origin (`http://localhost:5173`). Add a preview origin only when needed; avoid broad wildcard redirects.
- Password-reset email links redirect to the current app origin. The app listens for `PASSWORD_RECOVERY`, validates password confirmation, and calls `auth.updateUser({ password })`.
- Customize the recovery email template only after the redirect configuration is confirmed.

## Vercel
- Keep Hobby / Free; do not add payment methods or upgrade.
- Confirm Git repository is the intended project and production branch is `main`.
- Environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` on Production, Preview and Development.
- Publishable/anon keys are browser-visible by design. Never add service-role keys or database passwords to Vite variables.
- Current development pause: Ignore Build Step is `exit 0` to skip deployments. Clear it only for the final launch.
- Vercel runtime is set to Node 22.x to match GitHub workflows.
- `vercel.json` contains baseline security response headers; CSP is deferred until Supabase auth, font, and network requirements are verified.
- Before production launch, verify deployment protection/SSO does not block public custom-domain traffic. Do not disable protection on preview deployments without a reason.
- Deployment remains intentionally paused until development and testing are complete. Current deployments are canceled, and SSO/deployment protection is enabled; test public access through the final custom domain before launch.

## Points & free-entry coupon policy
- Award points only through admin-verified match results or an explicitly documented promo.
- Points are non-cash, non-transferable, and have no monetary value.
- Redeem: Solo 100, Duo 200, Squad 400. TDM is excluded.
- Coupons are mode-bound, single-use, and expire 90 days from issue.
- Registration must still meet tournament profile/team/slot rules. Redemption is not a guaranteed seat until the registration RPC confirms.
- A cancellation after coupon use does not automatically refund points/coupon. Support can review an issue; do not promise a reversal.
- Verify these rules and the database constraints together during release tests.

## Database reproducibility (blocked / not a restore)
The live project contains historical schema changes whose earliest six SQL files were never committed. The catalog inventory in `SCHEMA_STATUS.md` is not a full schema dump. Do not guess old migration SQL or replay those migrations against the active database.
To produce a true restore baseline:
1. Export the full schema from the Supabase Dashboard or a trusted `supabase db dump --schema public` workflow, including functions, triggers, grants, policies, extensions and sequences.
2. Remove all user data and secrets from the dump; review for owner-only objects and auth references.
3. Restore only into a separate disposable project/branch (do not reset or overwrite production).
4. Compare tables, constraints, indexes, RLS policies, function definitions and grants against the live catalog.
5. Commit the verified baseline and document the exact Supabase CLI version/commands.

## Additional engineering gates
- [x] Commit `package-lock.json` and use reproducible `npm ci` installs in CI/web/Android workflows. Verify the latest CI run.
- [x] Current npm audit returned 0 vulnerabilities after Vite 6.4.6 upgrade; weekly Dependabot checks configured. Review future update PRs.
- [ ] Automated unit/integration tests added and executed; current CI only builds.
- [ ] Review Supabase Security Advisor warnings with authorization tests; no public access to privileged operations.
- [ ] Review 13 missing foreign-key indexes and RLS initplan performance finding. Do not drop unused indexes without workload evidence.
- [ ] Validate baseline response headers on a deployed preview; add CSP only after app/auth requirements are checked.

## Release gate
- [ ] Password recovery redirect allowlist verified
- [ ] Owner admin bootstrap completed
- [ ] Reproducible schema baseline verified on a disposable database
- [ ] Full functional tests passed
- [ ] Security/abuse review passed
- [ ] Free plan and no billing confirmed
- [ ] Production deployment and public domain checked
- [ ] Android APK install and device flow checked
- [ ] No payment collection until a legally reviewed, tested payment system is approved
