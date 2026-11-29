# BGMI Arena — Tournament Manager Prototype

A responsive frontend prototype for a BGMI community tournament platform.

## Included
- Overview dashboard, match listings and mode cards
- Solo, Duo, Squad and TDM prize chart display
- Tournament filters
- Leaderboard and My Teams screens
- Admin Preview toggle
- Mobile responsive layout

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

## Prototype limitations
This is UI-only. Authentication, database, wallet, payments, tournament registration, match room credentials, result verification, refunds, payout automation and admin persistence are not connected. Buttons use demo actions only.

## Tournament rules reflected
- Solo/Duo/Squad maps: Livik, Erangel, Miramar only
- Duo: 2 players/team; Squad: 4 players/team
- TDM: 4v4; only winning team gets cash; losing team earns 20 points/player
- Prize charts are the currently agreed proposal; validate collection and expenses before publishing.
- Paid-entry/cash tournaments require legal, payment-provider and game publisher policy review before launch.

## Stack
React + Vite + plain CSS. Backend integration planned with Supabase after product/rules validation.
## Web + Android App

- **Website:** deploys automatically through Vercel from `main`.
- **Installable web app (PWA):** supported Android browsers can install from the browser's install menu; iPhone users can use Safari Share → Add to Home Screen.
- **Native Android APK:** GitHub Actions workflow `Build Android APK` builds a debug APK and stores it as a downloadable workflow artifact (14-day retention). It is not Play Store-signed for release.
- The APK build uses Capacitor 8.6.x, Java 21, and Node 22. Public Supabase client configuration is supplied at build time; no service-role key is included.

**App release status:** Android wrapper and automated APK build workflow are configured. The first APK artifact is pending CI build. Website and app currently share the same frontend; offline support is limited to the cached app shell and static assets.
