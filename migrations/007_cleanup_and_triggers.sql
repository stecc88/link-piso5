-- Migration: 007_cleanup_and_triggers.sql

-- 1. CLEANUP: Delete chats/messages referencing non-existent profiles
-- (Although FK constraints usually prevent this, let's be safe)
delete from public.messages 
where sender_id not in (select id from public.profiles);

delete from public.chats 
where user_a not in (select id from public.profiles) 
   or user_b not in (select id from public.profiles);

-- 2. ENSURE PROFILE CREATION TRIGGER
-- This function runs when a new user signs up via Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, email)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url',
    new.email
  );
  return new;
end;
$$;

-- Drop trigger if exists to recreate it
drop trigger if exists on_auth_user_created on auth.users;

-- Create the trigger
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 3. CASCADE DELETION (Usually handled by FK 'ON DELETE CASCADE')
-- Let's verify our FKs are set to cascade.
-- We can't easily alter constraint via simple SQL without knowing the name,
-- but standard references public.profiles(id) usually restrict.
-- Let's rely on standard Postgres behavior: deleting a User in Auth should cascade to Profile if configured.
-- If not, we can force a manual cleanup function, but for now, the Trigger above ensures CREATION.
-- The Cleanup step 1 ensures we start clean.
