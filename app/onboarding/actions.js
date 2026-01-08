'use server'

import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

export async function submitOnboarding(formData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return redirect('/login')
  }

  // Extract Data
  const full_name = formData.get('full_name')
  const birth_date = formData.get('birth_date')
  const gender = formData.get('gender')
  const location = formData.get('location')
  const role = formData.get('role') // 'seeker' or 'offerer' or 'both' -> logic needed
  const budget_min = formData.get('budget_min')
  const budget_max = formData.get('budget_max')
  const bio = formData.get('bio')

  // Map Role to booleans
  // UI will send 'seeker', 'offerer', 'both'
  let is_looking_for_room = false
  let has_room_to_offer = false
  if (role === 'seeker') is_looking_for_room = true
  if (role === 'offerer') has_room_to_offer = true
  if (role === 'both') {
    is_looking_for_room = true
    has_room_to_offer = true
  }

  // 1. Upsert Profile (Ensure it exists and has name)
  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      email: user.email,
      full_name: full_name,
      updated_at: new Date().toISOString(),
    })

  if (profileError) {
    console.error('Profile Error:', profileError)
    return { error: 'Failed to save profile. ' + profileError.message }
  }

  // 2. Upsert Onboarding Data
  const { error: onboardingError } = await supabase
    .from('onboarding_data')
    .upsert({
      user_id: user.id,
      birth_date,
      gender,
      location,
      is_looking_for_room,
      has_room_to_offer,
      budget_min: budget_min ? parseFloat(budget_min) : null,
      budget_max: budget_max ? parseFloat(budget_max) : null,
      bio,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id'
    })

  if (onboardingError) {
    console.error('Onboarding Error:', onboardingError)
    return { error: 'Failed to save onboarding data. ' + onboardingError.message }
  }

  revalidatePath('/')
  redirect('/')
}
