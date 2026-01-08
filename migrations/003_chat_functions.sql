-- Migration: 003_chat_functions.sql
-- Description: Adds Security Definer RPC functions for safe messaging.
-- Author: PisoLink Dev Team
-- Created at: 2026-01-06

-- 1. Helper function to check match status (re-declaration for clarity/migration sequence)
create or replace function public.are_users_matched(user_a uuid, user_b uuid)
returns boolean
language plpgsql
security definer
as $$
declare
    match_a boolean;
    match_b boolean;
begin
    select exists(select 1 from public.matches where actor_id = user_a and target_id = user_b and action = 'like') into match_a;
    select exists(select 1 from public.matches where actor_id = user_b and target_id = user_a and action = 'like') into match_b;
    return match_a and match_b;
end;
$$;

-- 2. Send Message RPC
-- Enforces that a match exists before inserting a message.
-- This bypasses RLS for the CHECK but enforces logic strictly.
create or replace function public.send_message(
    receiver_id uuid,
    content text
)
returns json
language plpgsql
security definer
as $$
declare
    current_user_id uuid;
    is_matched boolean;
    new_message_id uuid;
begin
    current_user_id := auth.uid();
    
    -- 1. Validate Auth
    if current_user_id is null then
        raise exception 'Not authenticated';
    end if;

    -- 2. Validate Match
    is_matched := public.are_users_matched(current_user_id, receiver_id);
    
    if not is_matched then
        raise exception 'Users are not matched. Cannot send message.';
    end if;

    -- 3. Insert Message
    insert into public.messages (sender_id, receiver_id, content)
    values (current_user_id, receiver_id, content)
    returning id into new_message_id;

    return json_build_object('success', true, 'id', new_message_id);
end;
$$;
