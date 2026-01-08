-- Migration: 004_create_chats_table.sql

create table public.chats (
  id uuid default gen_random_uuid() primary key,
  user_a uuid references public.profiles(id) not null,
  user_b uuid references public.profiles(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()),

  -- Enforce order to prevent duplicate pairs (e.g. A-B and B-A)
  constraint chats_user_order_check check (user_a < user_b),
  constraint chats_unique_pair unique (user_a, user_b)
);

-- Indexes for performance
create index chats_user_a_idx on public.chats(user_a);
create index chats_user_b_idx on public.chats(user_b);

-- Security
alter table public.chats enable row level security;

create policy "Users can view chats they belong to"
  on public.chats for select
  to authenticated
  using (auth.uid() = user_a or auth.uid() = user_b);

-- Only system/functions should insert chats usually, but for now allow strict creation
create policy "System can create chats"
  on public.chats for insert
  to authenticated
  with check (auth.uid() = user_a or auth.uid() = user_b);
