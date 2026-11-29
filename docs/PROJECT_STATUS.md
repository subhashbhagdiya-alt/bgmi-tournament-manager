# BGMI Tournament Manager — Project Status

Last reviewed: 2026-11-29

## Current architecture

- Source of truth: GitHub repository.
- Frontend: React + Vite.
- Hosting: Vercel, linked to GitHub `main` for automatic deployments.
- Backend data/auth: Supabase project in Mumbai region.
- Supabase is intentionally limited to database/auth workloads. Schema changes must be tracked as SQL migrations in this repository; do not use the dashboard as the source of truth for future schema changes.

## Verified current state

- [x] GitHub repository exists and contains the React/Vite prototype.
- [x] Vercel Git project is linked to this GitHub repository.
- [x] Vercel production deployment was READY for commit `a63524cdda1552a2d71c2d1bd7f0ff63f7fac849` at the latest review.
- [x] Supabase project exists and was ACTIVE_HEALTHY at last check.
- [x] Core tables have Row Level Security enabled.
- [x] Player game profile table exists for BGMI Gaming UID and Gaming Name.
- [x] Private tournament room credential table and five-minute reveal authorization RPC exist.
- [x] Direct client access to private room credentials is denied.
- [ ] Original Supabase migration SQL is not yet present in GitHub; migration history names and a live-schema type snapshot are documented. Do not make further DDL changes until a verified baseline is reconstructed.

## Implemented tournament rules in the prototype

- Maps: Livik, Erangel, Miramar.
- Duo: 8 complete teams minimum on Livik; 14 on Erangel/Miramar.
- Squad: 8 complete teams minimum on Livik; 14 on Erangel/Miramar.
- Solo: 8 players minimum on Livik; 14 on Erangel/Miramar.
- Duo and Squad charts show team total and per-person split.
- TDM is intentionally not finalized; it remains a separate pending rules stage.

## Known gaps — do not launch with real money

### Frontend
- [ ] Replace demo tournament/player/leaderboard/wallet data with backend reads.
- [x] Add Supabase email sign-up, sign-in, sign-out, and persisted-session handling in the frontend (live account flow still needs manual verification).
- [x] Add authenticated BGMI Gaming UID and Gaming Name form with client-side validation and user-scoped upsert (live save/read still needs manual verification).
- [ ] Implement team creation, invitations, acceptance, and roster limits.
- [ ] Implement tournament registration with server-side capacity checks.
- [ ] Show room ID/password only through the authorized RPC after reveal time.
- [ ] Remove the fake Admin Preview toggle and all demo-only controls before public release.
- [ ] Add loading, empty, and error states.

### Backend and financial security
- [ ] Reconstruct and review a verified SQL baseline from the live database before any further DDL; then version-control all future migrations.
- [ ] Test RLS with multiple users, unauthenticated users, team captains, accepted members, and unrelated users.
- [ ] Resolve/document the Supabase Security Advisor warning for the SECURITY DEFINER room-access RPC; retain fixed search_path and strict authorization tests.
- [ ] Implement trusted admin authorization; never let users promote themselves through profile updates.
- [ ] Implement server-side registration, pricing, capacity, cancellation, refunds, points, and payouts.
- [ ] Integrate a compliant payment provider with signed webhook verification, idempotency, and reconciliation.
- [ ] Add rate limits, duplicate-account/registration checks, abuse controls, and immutable audit events.
- [ ] Add backup/recovery and incident-response procedures.

### Quality and release
- [ ] Add unit/integration tests for pricing calculations, registration limits, team rules, and access control.
- [x] GitHub Actions production build passed for commit `a63524cdda1552a2d71c2d1bd7f0ff63f7fac849` (run `46274130016`).
- [ ] Add dependency/security scanning and review findings.
- [ ] Validate mobile UX and accessibility.
- [ ] Complete legal, publisher-policy, and payment-provider compliance review before paid launch.

## Operating principle

GitHub is the source of truth for code, SQL migrations, policies, tests, CI, documentation, and release history. Avoid unnecessary database or hosting changes. Never put service-role or payment secrets in GitHub, frontend code, or public build artifacts.
