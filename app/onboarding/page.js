import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { OnboardingWizard } from '@/components/features/onboarding-wizard'

export default async function OnboardingPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return redirect('/login')
  }

  // Check if already has data? 
  // Maybe we want to allow editing here too? 
  // For now, if data exists, we could pre-fill, but the Wizard is client-side state.
  // We can fetch data and pass as initialData prop if we want "Resume" functionality.
  // For MVP, we just render the Wizard.

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 text-center mb-8">
        <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
          Bienvenido a PisoLink
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Vamos a configurar tu perfil para encontrar tu compañero ideal.
        </p>
      </div>
      <OnboardingWizard />
    </div>
  )
}
