import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { getCandidates } from '@/app/actions'
import { DiscoveryStack } from '@/components/features/discovery-stack'
 

export default async function ProtectedPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return redirect('/login')
  }

  // Check Onboarding Status
  const isDemo = process.env.DEMO_EMAIL && user.email === process.env.DEMO_EMAIL
  const { data: onboarding } = await supabase
    .from('onboarding_data')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!onboarding && !isDemo) {
    return redirect('/onboarding')
  }

  const signOut = async () => {
    'use server'
    const supabase = await createClient()
    await supabase.auth.signOut()
    return redirect('/login')
  }

  // Fetch Candidates
  const candidates = await getCandidates()

  return (
    <div className="flex-1 w-full flex flex-col items-center">
      <div className="w-full">
        <nav className="w-full flex justify-center border-b border-b-gray-200 h-16 bg-white sticky top-0 z-10">
          <div className="w-full max-w-md flex justify-between items-center px-4 text-sm">
            <div className="font-bold text-xl text-blue-600">PisoLink</div>
            <div className="flex items-center gap-4">
              <form action={signOut}>
                <button className="text-gray-500 hover:text-red-500 font-medium transition-colors">
                  Salir
                </button>
              </form>
            </div>
          </div>
        </nav>
      </div>

      <div className="animate-in flex-1 flex flex-col max-w-md w-full px-4 pt-6 pb-24">
        <main className="flex-1 flex flex-col items-center w-full">
           <div className="w-full max-w-md text-center space-y-3 mb-6">
             <h1 className="text-3xl font-extrabold">Encuentra tu compañero de piso ideal</h1>
             <p className="text-gray-600">
               Explora perfiles, haz match y conversa en tiempo real.
             </p>
           </div>
           <DiscoveryStack initialCandidates={candidates} />
        </main>
      </div>
    </div>
  )
}
