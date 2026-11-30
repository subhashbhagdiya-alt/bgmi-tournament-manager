# Supabase backend

The live app talks to an **existing** Supabase project (tables, row-level security and server functions
already live there). This repo does not change that backend.

The earlier `schema.sql` draft was removed because it did not match the real database.

Live mode needs two environment variables (Vercel project settings or a local `.env`):

    VITE_SUPABASE_URL=https://<project-ref>.supabase.co
    VITE_SUPABASE_ANON_KEY=<public anon/publishable key>

Known limits: paid entries stay `pending` (no payment integration or admin "mark paid" function yet);
admin screens appear only for users listed in `app_admins`.
