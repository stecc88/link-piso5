'use client'

import { useState } from 'react'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { X, Heart, MapPin, Euro } from 'lucide-react'
import { registerInteraction } from '@/app/actions'
import { Modal } from '@/components/ui/modal'
import Image from 'next/image'

export function DiscoveryStack({ initialCandidates }) {
  const [candidates, setCandidates] = useState(initialCandidates)
  const [matchModalOpen, setMatchModalOpen] = useState(false)
  
  if (candidates.length === 0) {
    return (
      <div className="text-center p-10 bg-white rounded-3xl border border-gray-200 shadow-sm">
        <h3 className="text-xl font-semibold mb-2">¡No hay más perfiles!</h3>
        <p className="text-gray-500">Vuelve más tarde para ver gente nueva.</p>
      </div>
    )
  }

  const currentProfile = candidates[0]

  const handleInteraction = async (action) => {
    const targetId = currentProfile.user_id
    
    // Optimistic Update: Remove card immediately
    const nextCandidates = candidates.slice(1)
    setCandidates(nextCandidates)

    // Server Action
    const result = await registerInteraction(targetId, action)
    
    if (result?.isMatch) {
      setMatchModalOpen(true)
    }
  }

  // Calculate Age (Roughly)
  const age = new Date().getFullYear() - new Date(currentProfile.birth_date).getFullYear()

  return (
    <>
      <div className="relative w-full max-w-sm mx-auto h-[600px]">
        {/* Background Cards Stack Effect */}
        {candidates.length > 1 && (
          <div className="absolute top-4 left-0 right-0 mx-4 h-full bg-gray-200 rounded-3xl -z-10 transform scale-95" />
        )}
        
        <Card className="h-full flex flex-col overflow-hidden border-2 shadow-lg animate-in fade-in zoom-in-95 duration-300">
          <div className="flex-1 bg-gray-100 relative">
             {/* Avatar Placeholder or Image */}
             {currentProfile.profiles?.avatar_url ? (
               <Image 
                 src={currentProfile.profiles.avatar_url} 
                 alt={currentProfile.profiles.full_name}
                 fill
                 sizes="(max-width: 640px) 100vw, 640px"
                 className="object-cover"
               />
             ) : (
               <div className="w-full h-full flex items-center justify-center bg-blue-100 text-blue-400">
                 <span className="text-6xl font-bold">{currentProfile.profiles?.full_name?.[0]}</span>
               </div>
             )}
             
             {/* Gradient Overlay */}
             <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />

             {/* Info Overlay */}
             <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                <h2 className="text-3xl font-bold mb-1">
                  {currentProfile.profiles?.full_name}, {age}
                </h2>
                <div className="flex items-center gap-2 text-sm font-medium opacity-90 mb-2">
                  <MapPin size={16} />
                  {currentProfile.location}
                </div>
                {currentProfile.budget_min && (
                  <div className="flex items-center gap-2 text-sm font-medium opacity-90">
                    <Euro size={16} />
                    {currentProfile.budget_min} - {currentProfile.budget_max}
                  </div>
                )}
             </div>
          </div>

          <CardContent className="p-4 bg-white min-h-[100px]">
            <p className="text-gray-600 text-sm line-clamp-3">
              {currentProfile.bio}
            </p>
          </CardContent>

          <CardFooter className="p-6 pt-2 flex justify-between gap-6 bg-white">
            <Button 
              variant="outline" 
              size="lg" 
              className="flex-1 rounded-full border-2 border-red-500 text-red-500 hover:bg-red-50 hover:border-red-600"
              onClick={() => handleInteraction('pass')}
            >
              <X size={28} />
            </Button>
            <Button 
              size="lg" 
              className="flex-1 rounded-full bg-green-500 hover:bg-green-600 text-white shadow-lg shadow-green-200"
              onClick={() => handleInteraction('like')}
            >
              <Heart size={28} fill="currentColor" />
            </Button>
          </CardFooter>
        </Card>
      </div>

      <Modal 
        isOpen={matchModalOpen} 
        onClose={() => setMatchModalOpen(false)}
        title="¡Es un Match! 🎉"
        className="text-center"
      >
        <div className="flex flex-col items-center gap-4 py-6">
          <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-2">
            <Heart size={40} fill="currentColor" />
          </div>
          <p className="text-lg text-gray-600">
            Tú y <strong>{currentProfile.profiles?.full_name}</strong> os habéis gustado.
          </p>
          <div className="w-full flex flex-col gap-2 mt-4">
             <Button fullWidth onClick={() => window.location.href = '/matches'}>
               Enviar Mensaje
             </Button>
             <Button variant="ghost" fullWidth onClick={() => setMatchModalOpen(false)}>
               Seguir Buscando
             </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
