-- =====================================================================
-- BEYI POWA: migration 006 (notifications). Run ONCE in Supabase -> SQL Editor,
-- BEFORE you deploy the new app code. Safe to run again.
--
-- Stores the phones that agreed to get chat notifications, and remembers
-- which messages were already announced so nobody is notified twice.
-- =====================================================================
create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "manage my push subscriptions" on public.push_subscriptions;
create policy "manage my push subscriptions" on public.push_subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Only the server (service key) touches this table; no policies on purpose.
create table if not exists public.push_log (
  message_id uuid primary key references public.messages(id) on delete cascade,
  sent_at    timestamptz not null default now()
);
alter table public.push_log enable row level security;
