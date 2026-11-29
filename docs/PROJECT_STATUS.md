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
- [x] Team-security migrations are applied and version-controlled (`20261129145419_secure_team_creation_and_invites`, `20261129145810_set_tdm_team_roster_to_four`).
- [ ] Original SQL source for the first six historical migrations is still missing; reconstruct a verified baseline before future structural changes.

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
- [x] Add secure team creation, invite-code join, captain invite rotation, and server-side roster capacity checks (Duo 2 / Squad 4 / TDM 4).
- [ ] Manually test team creation/join/rotation with two real authenticated accounts and verify unauthorized access is denied.
- [ ] Implement tournament registration with server-side capacity checks.
- [ ] Show room ID/password only through the authorized RPC after reveal time.
- [ ] Remove the fake Admin Preview toggle and all demo-only controls before public release.
- [ ] Add loading, empty, and error states.

### Backend and financial security
- [ ] Reconstruct and review the six missing historical SQL migrations from the live database before future structural changes; version-control all future migrations.
- [ ] Test RLS/RPC authorization with multiple users, unauthenticated users, team captains, accepted members, and unrelated users.
- [ ] Review the five Supabase Security Advisor warnings for authenticated SECURITY DEFINER RPCs (four team RPCs plus room-access RPC); fixed search_path and explicit auth/ownership checks are implemented, but multi-user authorization tests remain pending.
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
