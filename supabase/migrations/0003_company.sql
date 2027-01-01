-- What a shop needs to work on these tables every day: its people and their sign-in.

create table staff (
  id uuid primary key,
  name text not null check (length(name) between 2 and 80),
  role text not null check (role in ('owner', 'yard', 'sales'))
);
alter table staff enable row level security;
create policy staff_read on staff for select using (staff_role() in ('owner', 'yard', 'sales'));

-- The order in which rows were added. The app reads them back in it.
alter table stones add column seq bigint generated always as identity;
alter table stone_costs add column seq bigint generated always as identity;
alter table slabs add column seq bigint generated always as identity;
alter table holds add column seq bigint generated always as identity;
alter table quotes add column seq bigint generated always as identity;
alter table jobs add column seq bigint generated always as identity;

-- ---------- Sign-in ----------

create table accounts (
  person_id uuid primary key references staff on delete cascade,
  email text not null unique check (email = lower(email) and email like '%_@_%'),
  password_hash text not null,               -- scrypt, with a salt of its own
  failed_tries integer not null default 0 check (failed_tries >= 0),
  locked_until timestamptz
);

create table sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'), -- the token itself is only in the browser
  person_id uuid not null references accounts on delete cascade,
  expires_at timestamptz not null
);
create index on sessions (person_id);

-- Only the server reads these: there are no policies and no grants.
alter table accounts enable row level security;
alter table sessions enable row level security;
revoke all on accounts, sessions from anon, authenticated;
