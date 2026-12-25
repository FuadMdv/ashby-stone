-- The yard in Postgres. The rules that must hold even if the app has a bug live here:
-- one active hold per slab, sizes that make sense, and cost out of reach of sales.

create extension if not exists btree_gist;

create table stones (
  id text primary key,
  name text not null unique,
  kind text not null check (kind in ('Granite', 'Quartzite', 'Marble', 'Soapstone', 'Quartz')),
  color text not null check (color in ('White', 'Grey', 'Black', 'Gold', 'Green', 'Blue')),
  finish text not null check (finish in ('Polished', 'Honed', 'Leathered')),
  thickness_cm smallint not null check (thickness_cm in (2, 3)),
  veined boolean not null,
  remnant_tier text not null check (remnant_tier in ('standard', 'premium')),
  price_sqft_cents integer not null check (price_sqft_cents > 0),
  photo_id text not null unique,
  photographer text not null
);

-- Cost sits in its own table, so a role that may not see it cannot select it by accident.
create table stone_costs (
  stone_id text primary key references stones (id) on delete cascade,
  cost_sqft_cents integer not null check (cost_sqft_cents > 0)
);

create table slabs (
  lot text primary key check (lot ~ '^(R-)?[0-9]{3,5}$'),
  stone_id text not null references stones (id),
  width_in numeric(6, 2) not null check (width_in between 25 and 140),
  height_in numeric(6, 2) not null check (height_in between 25 and 140),
  rack text not null check (rack ~ '^[A-F]$'),
  arrived_on date not null,
  parent_lot text references slabs (lot),
  is_remnant boolean not null default false,
  cut_on date,
  check (parent_lot is null or is_remnant),
  check (cut_on is null or cut_on >= arrived_on)
);
create index slabs_stone on slabs (stone_id) where cut_on is null;

create table holds (
  id bigint generated always as identity primary key,
  lot text not null references slabs (lot),
  customer text not null check (length(customer) between 2 and 80),
  email text not null check (email like '%_@_%'),
  placed_on date not null,
  last_day date not null,
  released_on date,
  -- Ten days in all, however often it is extended.
  check (last_day between placed_on and placed_on + 10),
  check (released_on is null or released_on >= placed_on),
  -- Two people may hold the same slab one after the other, never on the same day.
  exclude using gist (lot with =, daterange(placed_on, last_day, '[]') with &&) where (released_on is null)
);

create table quotes (
  number bigint generated always as identity (start with 1049) primary key,
  customer text not null,
  email text not null,
  street text not null,
  measure_on date,
  pieces jsonb not null check (jsonb_typeof(pieces) = 'array'),
  lots text[] not null check (cardinality(lots) between 1 and 2),
  price jsonb not null,
  status text not null default 'New' check (status in ('New', 'Accepted', 'Closed')),
  created_on date not null
);

create table jobs (
  id bigint generated always as identity (start with 516) primary key,
  quote_number bigint unique references quotes (number),
  customer text not null,
  title text not null,
  cut_on date not null,
  pieces jsonb not null check (jsonb_typeof(pieces) = 'array'),
  lots text[] not null check (cardinality(lots) between 1 and 2),
  moves jsonb,
  done_on date
);

-- The role comes from the signed token. A visitor of the public site has none.
create function staff_role() returns text language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb -> 'app_metadata' ->> 'role', '')
$$;

alter table stones enable row level security;
alter table stone_costs enable row level security;
alter table slabs enable row level security;
alter table holds enable row level security;
alter table quotes enable row level security;
alter table jobs enable row level security;

-- Anyone may see what is for sale.
create policy stones_read on stones for select using (true);
create policy slabs_read on slabs for select using (true);
create policy slabs_write on slabs for all using (staff_role() in ('owner', 'yard')) with check (staff_role() in ('owner', 'yard'));

create policy costs_read on stone_costs for select using (staff_role() in ('owner', 'yard'));

create policy holds_read on holds for select using (staff_role() in ('owner', 'yard', 'sales'));
create policy holds_change on holds for update using (staff_role() in ('owner', 'sales')) with check (staff_role() in ('owner', 'sales'));

create policy quotes_read on quotes for select using (staff_role() in ('owner', 'sales'));
create policy quotes_change on quotes for update using (staff_role() in ('owner', 'sales')) with check (staff_role() in ('owner', 'sales'));

create policy jobs_read on jobs for select using (staff_role() in ('owner', 'yard', 'sales'));
create policy jobs_add on jobs for insert with check (staff_role() in ('owner', 'sales'));
create policy jobs_change on jobs for update using (staff_role() in ('owner', 'yard')) with check (staff_role() in ('owner', 'yard'));

-- Customers' holds and quote requests arrive through the app's server, which checks and prices them first.
-- There is deliberately no insert policy for them here.
