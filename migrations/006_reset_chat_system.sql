-- Migration: 006_reset_chat_system.sql

-- 1. Drop existing tables to start fresh
drop table if exists public.messages cascade;
drop table if exists public.chats cascade;

-- 2. Re-create Tables with Gold Standard Architecture

-- CHATS (Metadata for the room)
create table public.chats (
  id uuid default gen_random_uuid() primary key,
  user_a uuid references public.profiles(id) not null,
  user_b uuid references public.profiles(id) not null,
  last_message text,
  last_message_at timestamp with time zone default timezone('utc'::text, now()),
  created_at timestamp with time zone default timezone('utc'::text, now()),

  -- Constraints
  constraint chats_user_order_check check (user_a < user_b),
  constraint chats_unique_pair unique (user_a, user_b)
);

-- MESSAGES (Persistence)
create table public.messages (
  id uuid default gen_random_uuid() primary key,
  chat_id uuid references public.chats(id) on delete cascade not null,
  sender_id uuid references public.profiles(id) not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Indexes
create index chats_user_a_idx on public.chats(user_a);
create index chats_user_b_idx on public.chats(user_b);
create index messages_chat_id_idx on public.messages(chat_id);
create index messages_created_at_idx on public.messages(created_at);

-- RLS (Security)
alter table public.chats enable row level security;
alter table public.messages enable row level security;

-- Policies for CHATS
create policy "Users can view their chats"
  on public.chats for select
  to authenticated
  using (auth.uid() = user_a or auth.uid() = user_b);

create policy "System can create chats"
  on public.chats for insert
  to authenticated
  with check (true); -- Usually restricted, but for MVP/Trigger logic allow

-- Policies for MESSAGES
create policy "Users can view messages in their chats"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.chats
      where id = chat_id
      and (user_a = auth.uid() or user_b = auth.uid())
    )
  );

create policy "Users can insert messages in their chats"
  on public.messages for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.chats
      where id = chat_id
      and (user_a = auth.uid() or user_b = auth.uid())
    )
  );
