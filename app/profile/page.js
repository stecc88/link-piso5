import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { submitOnboarding } from '@/app/onboarding/actions'
import Image from 'next/image'

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const { data: onboarding } = await supabase
    .from('onboarding_data')
    .select('*')
    .eq('user_id', user.id)
    .single()

  const signOut = async () => {
    'use server'
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect('/login')
  }

  return (
    <div className="flex flex-col items-center min-h-screen pb-24 px-4 pt-6">
      <div className="w-full max-w-md space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Mi Perfil</h1>
        
        <Card>
          <CardHeader className="flex flex-row items-center gap-4 pb-2">
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-2xl font-bold text-blue-600 overflow-hidden">
               {profile?.avatar_url ? (
                 <Image src={profile.avatar_url} alt={profile?.full_name || 'Avatar'} width={64} height={64} className="w-full h-full object-cover" />
               ) : (
                 profile?.full_name?.[0]
               )}
            </div>
            <div>
              <CardTitle>{profile?.full_name}</CardTitle>
              <p className="text-sm text-gray-500">{user.email}</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-4 border-t border-gray-100">
             <div>
               <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Bio</label>
               <p className="text-gray-700 mt-1">{onboarding?.bio || 'Sin biografía.'}</p>
             </div>
             
             <div className="grid grid-cols-2 gap-4">
               <div>
                 <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Ubicación</label>
                 <p className="text-gray-900">{onboarding?.location}</p>
               </div>
               <div>
                 <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Rol</label>
                 <p className="text-gray-900">
                   {onboarding?.is_looking_for_room && onboarding?.has_room_to_offer 
                     ? 'Ambos' 
                     : onboarding?.is_looking_for_room 
                       ? 'Busca habitación' 
                       : 'Ofrece habitación'}
                 </p>
               </div>
             </div>
          </CardContent>
        </Card>

        <form action={signOut}>
          <Button variant="outline" fullWidth className="text-red-600 border-red-200 hover:bg-red-50">
            Cerrar Sesión
          </Button>
        </form>
        
        <p className="text-center text-xs text-gray-400">
          Versión 1.0.0 • PisoLink
        </p>
      </div>
    </div>
  )
}
