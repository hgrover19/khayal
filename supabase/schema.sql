-- Run once in Supabase > SQL Editor.
-- One row per saved thing: 'profile', 'day:2026-12-25', 'meals'.
create table if not exists public.entries (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (char_length(key) <= 80),
  value jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.entries enable row level security;

-- Each person can only ever see and change their own rows.
create policy "Own rows only" on public.entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.entries to authenticated;
revoke all on public.entries from anon;
