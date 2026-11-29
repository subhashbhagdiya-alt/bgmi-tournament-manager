# Security Policy

## Scope

This project is a tournament application prototype. It is **not approved for real-money operation**. Authentication, registration, payments, refunds, payouts, and administrative workflows must not be treated as production-ready until implemented and independently tested.

## Reporting a vulnerability

Do not publish exploitable details in a public issue. Report suspected vulnerabilities privately to the repository owner through GitHub's private vulnerability reporting feature, if enabled. Include affected component, impact, reproduction steps, and logs with secrets and personal data removed.

## Non-negotiable security requirements

- Never commit API secrets, service-role keys, payment secrets, webhook signing secrets, private room passwords, or user data.
- Browser code may contain only public/publishable keys protected by strict Row Level Security (RLS).
- Privileged operations must run server-side with least-privilege credentials.
- Never trust client-submitted prices, payment status, wallet balances, points, match results, or admin roles.
- Verify payment webhooks cryptographically and make financial processing idempotent.
- Keep private tournament room credentials inaccessible through direct table reads; reveal only after server-side authorization and the configured five-minute cutoff.
- Apply authorization tests to both allowed and denied access paths.
- Keep audit trails for financial and administrative actions.
- Do not launch paid tournaments until legal, game-publisher, payment-provider, fraud, refund, and operational reviews are complete.

## Secret handling

Use local environment variables for development and the hosting provider's encrypted environment-variable store for deployment. Commit only `.env.example` with placeholder values. Rotate any credential that is accidentally exposed; deleting the commit alone is not sufficient.

## Database security-advisor notes
The current Supabase advisor reports SECURITY DEFINER RPCs exposed to authenticated clients; these are intentional API entry points and must perform ownership/admin checks internally. The two anonymous SECURITY DEFINER RPCs `get_public_leaderboard` and `get_tournament_capacity` are public read-only features. Trigger-only notification/capacity functions have direct execute privileges revoked. Advisor output is not a substitute for the deferred penetration/authorization tests.
