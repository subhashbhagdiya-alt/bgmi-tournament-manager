-- Allow re-registering after a cancellation while preventing multiple active entries.
drop index if exists public.registrations_tournament_captain_unique;
create unique index registrations_tournament_captain_active_unique
 on public.registrations(tournament_id,captain_user_id)
 where status in ('pending','confirmed','waitlisted');
drop index if exists public.registrations_tournament_team_unique;
create unique index registrations_tournament_team_active_unique
 on public.registrations(tournament_id,team_id)
 where team_id is not null and status in ('pending','confirmed','waitlisted');