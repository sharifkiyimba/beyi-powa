-- =====================================================================
-- BEYI POWA: migration 005 (chat safety). Run ONCE in Supabase -> SQL Editor,
-- BEFORE you deploy the new app code. Safe to run again.
--
-- What it adds:
--   1. Block a person. A blocked person cannot send you messages or start a
--      new chat with you. They are not told; their message just does not send.
--   2. Report a chat. You (the admin) can then read that one chat, and only
--      chats that someone has reported.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Blocks
-- ---------------------------------------------------------------------
create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.user_blocks enable row level security;

drop policy if exists "see my blocks" on public.user_blocks;
create policy "see my blocks" on public.user_blocks
  for select using (blocker_id = auth.uid());

drop policy if exists "block someone" on public.user_blocks;
create policy "block someone" on public.user_blocks
  for insert with check (blocker_id = auth.uid());

drop policy if exists "unblock someone" on public.user_blocks;
create policy "unblock someone" on public.user_blocks
  for delete using (blocker_id = auth.uid());

-- True when either person has blocked the other.
create or replace function public.is_blocked_pair(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))
$$;

-- What the app asks when it opens a chat: 'ok', 'blocked_by_me' or 'unavailable'.
-- (The blocked person only ever sees 'unavailable', so they are not told who did it.)
create or replace function public.chat_status(p_conversation uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  c public.conversations;
  other uuid;
begin
  select * into c from public.conversations where id = p_conversation;
  if not found or auth.uid() is null or auth.uid() not in (c.initiator_id, c.recipient_id) then
    return 'unavailable';
  end if;
  other := case when c.initiator_id = auth.uid() then c.recipient_id else c.initiator_id end;
  if exists (select 1 from public.user_blocks where blocker_id = auth.uid() and blocked_id = other) then
    return 'blocked_by_me';
  end if;
  if exists (select 1 from public.user_blocks where blocker_id = other and blocked_id = auth.uid()) then
    return 'unavailable';
  end if;
  return 'ok';
end $$;

-- Sending a message needs: you are in the chat, and nobody has blocked the other.
create or replace function public.can_send_in(p_conversation uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversations c
    where c.id = p_conversation
      and auth.uid() in (c.initiator_id, c.recipient_id)
      and not public.is_blocked_pair(c.initiator_id, c.recipient_id))
$$;

drop policy if exists "participants send messages" on public.messages;
create policy "participants send messages" on public.messages
  for insert with check (sender_id = auth.uid() and public.can_send_in(conversation_id));

drop policy if exists "logged-in user starts conversation" on public.conversations;
create policy "logged-in user starts conversation" on public.conversations
  for insert with check (initiator_id = auth.uid() and not public.is_blocked_pair(initiator_id, recipient_id));

-- ---------------------------------------------------------------------
-- 2. Reporting a chat
-- ---------------------------------------------------------------------
alter table public.reports
  add column if not exists conversation_id uuid references public.conversations(id) on delete set null;

-- Admin only: the messages of a chat that has an open or past report.
create or replace function public.admin_reported_chat(p_conversation uuid)
returns table (sender_id uuid, sender_name text, body text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  if not exists (select 1 from public.reports where conversation_id = p_conversation) then
    raise exception 'this chat has not been reported';
  end if;
  return query
    select m.sender_id, coalesce(nullif(p.shop_name, ''), p.full_name), m.body, m.created_at
    from public.messages m join public.profiles p on p.id = m.sender_id
    where m.conversation_id = p_conversation
    order by m.created_at desc
    limit 100;
end $$;

grant execute on function public.is_blocked_pair(uuid, uuid) to authenticated;
grant execute on function public.chat_status(uuid) to authenticated;
grant execute on function public.can_send_in(uuid) to authenticated;
grant execute on function public.admin_reported_chat(uuid) to authenticated;
