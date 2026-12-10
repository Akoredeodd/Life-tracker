-- Run this once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists motion_items (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null,
  value jsonb,
  u bigint not null,
  deleted boolean not null default false,
  srv timestamptz not null default now(),
  primary key (user_id, key)
);
alter table motion_items enable row level security;
create policy "Users manage only their own rows" on motion_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create or replace function motion_set_srv() returns trigger as $$
begin new.srv := clock_timestamp(); return new; end;
$$ language plpgsql;
drop trigger if exists motion_srv_trg on motion_items;
create trigger motion_srv_trg before insert or update on motion_items
  for each row execute function motion_set_srv();
create index if not exists motion_srv_idx on motion_items (user_id, srv);
