-- Migration: 005_handle_match_logic.sql

-- 1. RPC function to safely create a chat if match is reciprocal
create or replace function public.handle_new_match()
returns trigger
language plpgsql
security definer
as $$
declare
    reverse_match boolean;
    u1 uuid;
    u2 uuid;
begin
    -- Only proceed if action is 'like'
    if new.action != 'like' then
        return new;
    end if;

    -- Check if the target has already liked the actor
    select exists(
        select 1 from public.matches
        where actor_id = new.target_id
        and target_id = new.actor_id
        and action = 'like'
    ) into reverse_match;

    if reverse_match then
        -- Sort UUIDs to respect the (user_a < user_b) constraint
        if new.actor_id < new.target_id then
            u1 := new.actor_id;
            u2 := new.target_id;
        else
            u1 := new.target_id;
            u2 := new.actor_id;
        end if;

        -- Idempotent insert: Do nothing if chat already exists
        insert into public.chats (user_a, user_b)
        values (u1, u2)
        on conflict (user_a, user_b) do nothing;
    end if;

    return new;
end;
$$;

-- 2. Trigger on matches table
create trigger on_match_created
    after insert on public.matches
    for each row
    execute function public.handle_new_match();
