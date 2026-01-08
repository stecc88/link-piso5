'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getCandidates(limit = 10) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  // 1. Get my interacted IDs to exclude them
  const { data: interactions } = await supabase
    .from('matches')
    .select('target_id')
    .eq('actor_id', user.id)

  const interactedIds = interactions?.map(i => i.target_id) || []
  interactedIds.push(user.id) // Exclude myself

  // 2. Fetch candidates
  // TODO: Add smart filtering based on preferences later.
  // For now, fetch anyone I haven't interacted with.
  const { data: candidates, error } = await supabase
    .from('onboarding_data')
    .select(`
      user_id,
      bio,
      birth_date,
      gender,
      location,
      budget_min,
      budget_max,
      is_looking_for_room,
      has_room_to_offer,
      profiles (
        full_name,
        avatar_url
      )
    `)
    .not('user_id', 'in', `(${interactedIds.join(',')})`)
    .limit(limit)

  if (error) {
    console.error('Error fetching candidates:', error)
    return []
  }

  return candidates
}

export async function registerInteraction(targetId, action) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  // 1. Record interaction
  const { error } = await supabase
    .from('matches')
    .insert({
      actor_id: user.id,
      target_id: targetId,
      action: action // 'like' or 'pass'
    })

  if (error) {
    console.error('Interaction error:', error)
    return { error: 'Failed to record interaction' }
  }

  let isMatch = false

  // 2. Check for Match (only if I liked)
  if (action === 'like') {
    // Check if target already liked me
    const { data: existingLike } = await supabase
      .from('matches')
      .select('id')
      .eq('actor_id', targetId)
      .eq('target_id', user.id)
      .eq('action', 'like')
      .single()

    if (existingLike) {
      isMatch = true
      // Here we could trigger a notification or create a chat room record if we had one.
    }
  }

  revalidatePath('/') // Refresh discovery
  return { success: true, isMatch }
}
