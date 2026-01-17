-- Migration: 009_remove_legacy_send_message.sql
-- Context: El sistema de chat actual usa chat_id y Broadcast.
-- La función legacy send_message (receiver_id, content) no se utiliza
-- y puede generar advertencias y confusión en auditorías.
-- Acción: Drop función legacy si existe.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM pg_proc 
    WHERE proname = 'send_message'
      AND pg_function_is_visible(oid)
  ) THEN
    DROP FUNCTION IF EXISTS public.send_message(uuid, text);
  END IF;
END
$$;
