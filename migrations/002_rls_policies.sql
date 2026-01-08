-- Migration: 002_rls_policies.sql
-- Description: Defines Row Level Security (RLS) policies for all tables.
-- Security Model: "Zero Trust" - Explicit allow rules only.
-- Author: PisoLink Dev Team
-- Created at: 2026-01-06

-- ==========================================
-- 1. PROFILES
-- ==========================================
-- View: Publicly visible? No. Only 'matched' or 'potential' candidates should be visible.
-- However, for the discovery algorithm (feed), we need to read other profiles.
-- STRATEGY: Allow authenticated users to read basic profile info to facilitate matching.
-- Sensitive data is NOT in profiles table (it's in onboarding_data, which we can restrict more).
create policy "Public profiles are viewable by authenticated users"
    on public.profiles for select
    to authenticated
    using (true);

-- Update: Users can only update their own profile.
create policy "Users can update own profile"
    on public.profiles for update
    to authenticated
    using (auth.uid() = id);

-- Insert: Handled by Triggers usually, but allow self-insertion if done from client.
create policy "Users can insert own profile"
    on public.profiles for insert
    to authenticated
    with check (auth.uid() = id);

-- ==========================================
-- 2. ONBOARDING_DATA
-- ==========================================
-- View: Visible to authenticated users (needed for discovery cards).
create policy "Onboarding data viewable by authenticated users"
    on public.onboarding_data for select
    to authenticated
    using (true);

-- Update: Only owner.
create policy "Users can update own onboarding data"
    on public.onboarding_data for update
    to authenticated
    using (auth.uid() = user_id);

-- Insert: Only owner.
create policy "Users can insert own onboarding data"
    on public.onboarding_data for insert
    to authenticated
    with check (auth.uid() = user_id);

-- ==========================================
-- 3. PREFERENCES
-- ==========================================
-- View: PRIVATE. No one needs to see my preferences but me.
create policy "Users can view own preferences"
    on public.preferences for select
    to authenticated
    using (auth.uid() = user_id);

-- Update: Only owner.
create policy "Users can update own preferences"
    on public.preferences for update
    to authenticated
    using (auth.uid() = user_id);

-- Insert: Only owner.
create policy "Users can insert own preferences"
    on public.preferences for insert
    to authenticated
    with check (auth.uid() = user_id);

-- ==========================================
-- 4. MATCHES (Interactions)
-- ==========================================
-- View: Users can see interactions where they are the ACTOR (what they liked/passed).
-- They should NOT see who liked them unless it's a match (handled by application logic or specific 'match' view query).
-- However, to prevent data leakage, we start strict:
-- 1. I can see my own actions.
create policy "Users can see their own sent interactions"
    on public.matches for select
    to authenticated
    using (auth.uid() = actor_id);

-- Insert: I can only create interactions where I am the actor.
create policy "Users can create interactions as actor"
    on public.matches for insert
    to authenticated
    with check (auth.uid() = actor_id);

-- No Update/Delete on matches (History is immutable for MVP).

-- ==========================================
-- 5. MESSAGES
-- ==========================================
-- CRITICAL SECURITY: Messages only exchanged between MATCHED users.
-- But checking "is matched" in RLS for every row is expensive (joins).
-- Simplification for MVP: Sender or Receiver must be the current user.
-- Application Logic must enforce the "Match" existence before sending.
-- RLS acts as a fallback layer ensuring I can't read messages not belonging to me.

-- View: I can see messages sent by me OR received by me.
create policy "Users can view their own messages"
    on public.messages for select
    to authenticated
    using (auth.uid() = sender_id or auth.uid() = receiver_id);

-- Insert: I can only send messages as myself.
create policy "Users can send messages as themselves"
    on public.messages for insert
    to authenticated
    with check (auth.uid() = sender_id);

-- No Update/Delete on messages for MVP.

-- ==========================================
-- HELPER FUNCTIONS (SECURITY DEFINER)
-- ==========================================
-- Function to check if a match exists efficiently.
-- Useful for client-side checks or complex RLS if we decide to tighten message rules.
create or replace function public.are_users_matched(user_a uuid, user_b uuid)
returns boolean
language plpgsql
security definer
as $$
declare
    match_a boolean;
    match_b boolean;
begin
    -- Check if A liked B
    select exists(
        select 1 from public.matches 
        where actor_id = user_a and target_id = user_b and action = 'like'
    ) into match_a;

    -- Check if B liked A
    select exists(
        select 1 from public.matches 
        where actor_id = user_b and target_id = user_a and action = 'like'
    ) into match_b;

    return match_a and match_b;
end;
$$;
