-- Draft schema for the planned Supabase backend. Not applied by the app yet.
-- Money columns are integer rupees. Review with legal/payment advice before real cash is involved.

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  ign text not null check (char_length(ign) between 2 and 24),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table wallets (
  user_id uuid primary key references profiles on delete cascade,
  balance integer not null default 0 check (balance >= 0)
);

create table wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  type text not null check (type in ('credit','debit')),
  amount integer not null check (amount > 0),
  note text not null,
  created_at timestamptz not null default now()
);

create table tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mode text not null check (mode in ('Solo','Duo','Squad','TDM')),
  map text not null,
  fee integer not null default 0 check (fee >= 0),         -- per player
  prize_pool integer not null default 0 check (prize_pool >= 0),
  max_slots integer not null check (max_slots >= 1),       -- players (Solo) or teams
  starts_at timestamptz not null,
  status text not null default 'open' check (status in ('open','live','completed','cancelled')),
  room_id text,
  room_pass text,
  created_at timestamptz not null default now()
);

create table registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references tournaments on delete cascade,
  captain_id uuid not null references profiles on delete cascade,
  team_name text,
  players text[] not null,
  paid integer not null check (paid >= 0),
  created_at timestamptz not null default now(),
  unique (tournament_id, captain_id)
);

create table leaderboard (
  ign text primary key,
  points integer not null default 0
);

-- Row level security: users see/modify only their own rows; admins manage tournaments.
alter table profiles enable row level security;
alter table wallets enable row level security;
alter table wallet_transactions enable row level security;
alter table tournaments enable row level security;
alter table registrations enable row level security;
alter table leaderboard enable row level security;

create policy "own profile" on profiles for select using (id = auth.uid());
create policy "own wallet" on wallets for select using (user_id = auth.uid());
create policy "own transactions" on wallet_transactions for select using (user_id = auth.uid());
create policy "tournaments are public" on tournaments for select using (true);
create policy "admins manage tournaments" on tournaments for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin));
create policy "own registrations" on registrations for select using (captain_id = auth.uid());
create policy "leaderboard is public" on leaderboard for select using (true);

-- Wallet changes and registration MUST go through a server-side function (security definer / edge function)
-- that checks balance, slots and status in one transaction. Never let the browser write balances directly.
