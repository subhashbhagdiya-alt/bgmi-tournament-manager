# Supabase schema and migrations

## Current database state

The connected Supabase project is `ztveuftgtgmaallxnabo` (Mumbai region). Its migration history currently contains these applied versions:

- `20261129135148_initial_secure_tournament_schema`
- `20261129135200_tighten_team_read_policies`
- `20261129135221_explicitly_block_client_audit_access`
- `20261129135409_gaming_profiles_and_private_room_credentials`
- `20261129135421_auto_reveal_room_details_five_minutes_before_match`
- `20261129135430_explicit_deny_direct_room_credential_access`
- `20261129145419_secure_team_creation_and_invites`
- `20261129145810_set_tdm_team_roster_to_four`

**Migration history note:** The original SQL source files for the first six applied migrations are not present in this repository. The latest incremental migration `supabase/migrations/20261129145419_secure_team_creation_and_invites.sql` is version-controlled. Do not fabricate or replay guessed historical migrations against the live database. Before further structural changes, reconstruct and review a verified baseline/snapshot from the live catalog and document a clean migration workflow.

## Generated types

`src/lib/database.types.ts` is generated from the live Supabase schema. Regenerate it after approved schema changes and commit the resulting file. These types describe the API schema; they are not a replacement for SQL migrations, RLS tests, or security review.

## Security guardrails

- Never commit service-role or secret keys.
- Keep financial writes server-side; clients must not write payment, wallet, points, result, or audit records directly.
- Do not expose tournament room credentials except through the authorized reveal RPC.
- Test RLS and function authorization with multiple identities before launch.
