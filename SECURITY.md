# Security

## Reporting
Found a vulnerability? Please open a private security advisory on GitHub (Security tab) instead of a public issue.

## Current security model (read before deploying)
This app is a **frontend-only demo**. Everything runs in the browser, so:
- The wallet, registrations and Admin Preview are **not trustworthy**: anyone can edit browser storage or open the admin tab.
- Do **not** use it with real money or real room credentials in this state.

Before going live with real users or payments:
1. Add authentication (Supabase Auth) and server-side admin roles.
2. Move wallet, registration and payout logic to server-side functions; enable row level security (see `supabase/schema.sql`).
3. Use a payment provider's hosted checkout; never handle card/UPI data yourself.
4. Never put a Supabase `service_role` key or any secret in the frontend or in git. Only the public anon key belongs in `VITE_*` variables.
5. Keep `public/_headers` (CSP etc.) or equivalent headers on your host.
