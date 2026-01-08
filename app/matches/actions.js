'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Gets the list of chats for the current user.
 * Returns enriched data with partner profile.
 */
export async function getChats() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: chats, error } = await supabase
    .from('chats')
    .select(`
      id,
      user_a,
      user_b,
      last_message,
      last_message_at,
      profile_a:profiles!user_a(id, full_name, avatar_url),
      profile_b:profiles!user_b(id, full_name, avatar_url)
    `)
    .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
    .order('last_message_at', { ascending: false, nullsFirst: false })

  if (error) {
    console.error('Error fetching chats:', error)
    return []
  }

  // Transform to friendly format
  return chats.map(chat => {
    const isUserA = chat.user_a === user.id
    const partner = isUserA ? chat.profile_b : chat.profile_a
    return {
      chat_id: chat.id,
      partner_id: partner?.id,
      partner_name: partner?.full_name,
      partner_avatar: partner?.avatar_url,
      last_message: chat.last_message,
      timestamp: chat.last_message_at
    }
  })
}

/**
 * Gets message history for a specific chat.
 */
export async function getMessages(chatId) {
  const supabase = await createClient()
  
  const { data: messages, error } = await supabase
    .from('messages')
    .select('*')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Error fetching messages:', error)
    return []
  }

  return messages
}

/**
 * Sends a message using the "Gold Standard":
 * 1. Insert to DB (Persistence)
 * 2. Broadcast via Channel (Realtime) - *Handled by Client or Postgres Changes*
 * 
 * Note: Since Supabase Server Client doesn't support "socket.send()" directly in the same way,
 * we will stick to the robust pattern:
 * - Server: Inserts to DB.
 * - Client: Listens to 'broadcast' emitted by the SENDER CLIENT or listens to DB changes.
 * 
 * However, the user asked for "Chat = Broadcast".
 * Ideally, the CLIENT sends the broadcast for immediate delivery, and calls this Action for background save.
 * 
 * But for security, we want the server to validate.
 * We will perform the DB insert here. The client will handle the optimistic UI + Broadcast sending.
 */
export async function sendMessage(chatId, content) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  // 1. Insert Message
  const { error: msgError } = await supabase
    .from('messages')
    .insert({
      chat_id: chatId,
      sender_id: user.id,
      content: content.trim()
    })

  if (msgError) return { error: msgError.message }

  // 2. Update Chat Metadata (Last Message)
  const { error: chatError } = await supabase
    .from('chats')
    .update({
      last_message: content.trim(),
      last_message_at: new Date().toISOString()
    })
    .eq('id', chatId)

  if (chatError) console.error('Error updating chat metadata:', chatError)

  revalidatePath('/matches')
  return { success: true }
}

/**
 * Helper to find or create a chat ID between two users.
 * Used when clicking "Message" from a profile.
 */
export async function getOrCreateChat(targetUserId) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Ensure canonical order
  const [u1, u2] = user.id < targetUserId ? [user.id, targetUserId] : [targetUserId, user.id]

  // Check existence
  const { data: existing } = await supabase
    .from('chats')
    .select('id')
    .eq('user_a', u1)
    .eq('user_b', u2)
    .single()

  if (existing) return existing.id

  // Create if not exists
  const { data: newChat, error } = await supabase
    .from('chats')
    .insert({ user_a: u1, user_b: u2 })
    .select('id')
    .single()

  if (error) {
    console.error('Error creating chat:', error)
    return null
  }
  return newChat.id
}
