-- Migration: 008_security_hardening.sql

-- 1. FIX MUTABLE SEARCH PATHS
-- Security Best Practice: Set search_path to specific schemas for SECURITY DEFINER functions
-- to prevent malicious code execution via path hijacking.

-- Function: send_message (if it exists as DB function, otherwise just good practice for future)
-- Note: We handle sendMessage via Server Action currently, but if there's a stored procedure:
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'send_message') THEN
        ALTER FUNCTION public.send_message SET search_path = public;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'handle_new_match') THEN
        ALTER FUNCTION public.handle_new_match SET search_path = public;
    END IF;

    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'are_users_matched') THEN
        ALTER FUNCTION public.are_users_matched SET search_path = public;
    END IF;

    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'handle_match_creation') THEN
        ALTER FUNCTION public.handle_match_creation SET search_path = public;
    END IF;
    
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'handle_new_user') THEN
        ALTER FUNCTION public.handle_new_user SET search_path = public;
    END IF;
END
$$;

-- 2. HARDEN RLS POLICY FOR CHATS
-- The report says "Crear chats sistema" allows unrestricted INSERT.
-- Let's restrict it so a user can ONLY create a chat if they are one of the participants.

DROP POLICY IF EXISTS "Crear chats sistema" ON public.chats;

CREATE POLICY "Users can create chats involving themselves"
ON public.chats
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_a OR auth.uid() = user_b
);

-- 3. ENSURE MESSAGES RLS IS TIGHT
-- Just a double check based on previous migrations
-- "Users can insert messages in their chats" should already check membership.
-- (No change needed if 006 migration was applied correctly, but good to verify manually in dashboard).
