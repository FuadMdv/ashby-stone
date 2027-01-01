-- Messages from contractors that wait for a quote. They come from the shop's mailbox.
create table messages (
  id bigint generated always as identity (start with 44) primary key,
  source_id text unique,                     -- the Message-ID of the email, so the same one is taken once
  sender_name text not null check (length(sender_name) between 1 and 120),
  sender_company text,
  sender_email text check (sender_email like '%_@_%'),
  received_on date not null,
  body text not null check (length(body) between 10 and 4000),
  reading jsonb,                             -- what Claude wrote down; the app checks it again each time
  status text not null default 'Waiting' check (status in ('Waiting', 'Quoted', 'Closed')),
  seq bigint generated always as identity
);

alter table messages enable row level security;
create policy messages_read on messages for select using (staff_role() in ('owner', 'sales'));
create policy messages_change on messages for update using (staff_role() in ('owner', 'sales')) with check (staff_role() in ('owner', 'sales'));
