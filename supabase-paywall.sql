-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Adds paid access. Only your server can grant access; users can only read their own.

create table if not exists motion_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  paid_until timestamptz not null,
  last_ref text
);
alter table motion_access enable row level security;
drop policy if exists "Read own access" on motion_access;
create policy "Read own access" on motion_access for select using (auth.uid() = user_id);

create table if not exists motion_payments (
  ref text primary key,
  user_id uuid,
  amount bigint,
  currency text,
  created_at timestamptz not null default now()
);
alter table motion_payments enable row level security;  -- no policies: server only

-- Cloud sync now needs paid access.
drop policy if exists "Users manage only their own rows" on motion_items;
drop policy if exists "Paid users manage own rows" on motion_items;
create policy "Paid users manage own rows" on motion_items for all
  using (auth.uid() = user_id and exists (select 1 from motion_access a where a.user_id = auth.uid() and a.paid_until > now()))
  with check (auth.uid() = user_id and exists (select 1 from motion_access a where a.user_id = auth.uid() and a.paid_until > now()));

-- Give yourself free access (change the email, remove the two dashes at the start, then run):
-- insert into motion_access (user_id, paid_until) select id, '2099-12-31' from auth.users where email = 'you@example.com'
--   on conflict (user_id) do update set paid_until = excluded.paid_until;
