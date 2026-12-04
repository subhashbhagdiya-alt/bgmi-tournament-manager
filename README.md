# BGMI Arena — Tournament Manager

A responsive tournament platform for a BGMI community: browse and filter tournaments, register solo or as a team, earn points, see room details, and run everything from an admin panel.

It runs in two modes:

- **Demo mode (default):** offline, data saved in the browser (`localStorage`). No login or payments.
- **Live mode:** real accounts and data from Supabase. Switched on by environment variables (see below).

## Live mode (Supabase)

Set these two variables (Vercel project settings, or a local `.env`; see `.env.example`):

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<public anon/publishable key>
```

Then the app uses real sign in, matches, entries, teams, points and free-entry coupons, results and leaderboard, plus an admin panel for users listed in `app_admins`. Only the public key is used in the browser; never put the `service_role` key here.

Limits today: paid entries stay *pending* because the backend has no payment confirmation yet. Free and coupon entries are confirmed. See `supabase/README.md`.

## Demo mode features
- Tournament list with search, mode filters, sorting, live countdown and slot progress bars
- Join flow with validation (unique names, team size, balance, slots, duplicate entry)
- Wallet with demo top-ups and history; cancel for an automatic refund
- My Teams, match room ID/password (shown once the admin sets them)
- Rewards: coins, XP levels, daily streak, redeem coins for wallet credit
- Recommended-for-you suggestions, tournament details sheet, 4 themes
- Touch-friendly UI: large tap targets, bottom navigation, safe-area support, light vibration
- Hash routing (`#matches`, `#wallet`, …) so refresh and back button work

## Run locally
```bash
npm install
npm run dev
```

## Test and build
```bash
npm test
npm run build
```
CI runs both on every pull request (`.github/workflows/ci.yml`).

## Project layout
```
src/lib/        demo business rules, rewards, reducer, localStorage store, Supabase client
src/components/ demo UI pages and shared components
src/live/       live mode: API calls, session hook, auth, pages, admin
src/env.js      reads the Supabase env vars and decides the mode
supabase/       notes about the existing backend
tests/          unit tests
```

## Tournament rules reflected
- Solo/Duo/Squad maps: Livik, Erangel, Miramar only
- Duo: 2 players/team; Squad: 4 players/team
- TDM: 4v4; only the winning team gets cash; losing team earns 20 points/player
- Paid-entry/cash tournaments need legal, payment-provider and game publisher policy review before launch.

## Roadmap
1. Payment provider and an admin "confirm payment" function in the backend.
2. Result submission with screenshot proof and admin verification.
3. Live smoke test with real keys and email-confirmation settings.
