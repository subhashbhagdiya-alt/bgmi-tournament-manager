# BGMI Arena — Tournament Manager

A responsive tournament platform for a BGMI community: browse and filter tournaments, register solo or as a team, manage a wallet, see room details, and run everything from an admin panel.

> **Status:** working frontend app. Data is saved in the browser (`localStorage`). There is no server, login or real payment yet.

## Features
- Tournament list with search, mode filters, sorting, live countdown and slot progress bars
- Join flow: team name and in-game names, validation (unique names, team size, balance, slots, duplicate entry)
- Wallet with demo top-ups and a transaction history; cancel registration for an automatic refund
- My Teams: lineups, match room ID/password (shown once the admin sets them)
- Leaderboard (+10 points per join, admin can award points)
- Admin preview: create/delete tournaments, change status, set room credentials, award points, reset data
- **Rewards:** coins, XP levels (Rookie → Legend), daily streak reward, redeem 100 coins for ₹10 wallet credit
- **Recommended for you:** suggestions by start time, value for your wallet, your favourite mode, and filling-fast matches
- **Tournament details sheet:** tap any card for prize chart, rules and room details
- **Themes:** Neon Lime, Cyber Blue, Royal Gold, Crimson (Options menu)
- Touch-friendly UI: large tap targets, swipeable chips and cards, phone bottom navigation, safe-area support, light vibration feedback
- Hash routing (`#tournaments`, `#wallet`, …) so refresh and back button work

## Run locally
```bash
npm install
npm run dev
```

## Test and build
```bash
npm test          # business-rule tests (Node's built-in test runner, no extra deps)
npm run build
npm run preview
```
CI runs both on every push and pull request (`.github/workflows/ci.yml`).

## Project layout
```
src/lib/rules.js       pure business rules (validation, slots, formatting)
src/lib/rewards.js     levels, daily streak, coin redeem, suggestions, themes
src/lib/reducer.js     all state changes (register, cancel, refund, admin actions)
src/lib/store.js       persistence hook (localStorage today; swap for Supabase later)
src/components/        UI pages and shared components
src/data/seed.js       demo tournaments, modes and prize charts
supabase/schema.sql    draft database schema with row level security
tests/                 unit tests for rules and reducer
```

## Tournament rules reflected
- Solo/Duo/Squad maps: Livik, Erangel, Miramar only
- Duo: 2 players/team; Squad: 4 players/team
- TDM: 4v4; only the winning team gets cash; losing team earns 20 points/player
- Prize charts are the currently agreed proposal; validate collection and expenses before publishing.
- Paid-entry/cash tournaments require legal, payment-provider and game publisher policy review before launch.

## Roadmap (not built yet)
1. Supabase Auth and database using `supabase/schema.sql`. Registration and wallet changes must run server-side (RPC / edge function), never from the browser.
2. Real admin roles (the current Admin Preview has no protection).
3. Payment provider, payouts and refunds.
4. Result submission with screenshot proof and admin verification.
5. Deploy (GitHub Pages, Netlify or Vercel). `vite.config.js` already uses a relative base path.
