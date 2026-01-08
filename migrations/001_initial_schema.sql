-- Migration: 001_initial_schema.sql
-- Description: Sets up the initial schema for PisoLink (profiles, onboarding, preferences, matches, messages)
-- Author: PisoLink Dev Team
-- Created at: 2026-01-06

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. PROFILES
create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text not null,
    full_name text not null,
    avatar_url text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint profiles_email_key unique (email)
);

-- 2. ONBOARDING_DATA
create table public.onboarding_data (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    bio text,
    birth_date date not null,
    gender text not null check (gender in ('male', 'female', 'other')),
    location text not null,
    is_looking_for_room boolean not null default false,
    has_room_to_offer boolean not null default false,
    budget_min numeric,
    budget_max numeric,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint onboarding_data_user_id_key unique (user_id)
);

-- 3. PREFERENCES
create table public.preferences (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    target_gender text check (target_gender in ('male', 'female', 'other', 'any')),
    target_age_min int,
    target_age_max int,
    target_location text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint preferences_user_id_key unique (user_id)
);

-- 4. MATCHES
create table public.matches (
    id uuid primary key default uuid_generate_v4(),
    actor_id uuid not null references public.profiles(id) on delete cascade,
    target_id uuid not null references public.profiles(id) on delete cascade,
    action text not null check (action in ('like', 'pass')),
    created_at timestamptz not null default now(),
    constraint matches_actor_target_unique unique (actor_id, target_id),
    constraint matches_self_action_check check (actor_id != target_id)
);

-- 5. MESSAGES
create table public.messages (
    id uuid primary key default uuid_generate_v4(),
    sender_id uuid not null references public.profiles(id) on delete cascade,
    receiver_id uuid not null references public.profiles(id) on delete cascade,
    content text not null,
    is_read boolean not null default false,
    created_at timestamptz not null default now()
);

-- Indexes
create index idx_profiles_email on public.profiles(email);
create index idx_onboarding_location on public.onboarding_data(location);
create index idx_matches_actor_id on public.matches(actor_id);
create index idx_matches_target_id on public.matches(target_id);
create index idx_messages_sender_receiver on public.messages(sender_id, receiver_id);
create index idx_messages_created_at on public.messages(created_at);

-- RLS Enablement
alter table public.profiles enable row level security;
alter table public.onboarding_data enable row level security;
alter table public.preferences enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
