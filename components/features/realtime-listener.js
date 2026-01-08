'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Heart } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'
import { useNotificationStore } from '@/stores/notification-store'

export function RealtimeListener({ userId }) {
  const supabase = createClient()
  const router = useRouter()
  const pathname = usePathname()
  const [newMatch, setNewMatch] = useState(null)
  
  // Notification Store
  const markAsUnread = useNotificationStore(state => state.markAsUnread)
  
  // Audio Ref
  const audioRef = useRef(null)

  // Initialize Sound
  useEffect(() => {
    audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3')
    audioRef.current.volume = 0.5
  }, [])

  // Listener for Chat Notifications (BADGE + SOUND)
  useEffect(() => {
    if (!userId) return

    const channel = supabase
      .channel(`user_notifications:${userId}`)
      .on(
        'broadcast',
        { event: 'new_message_notification' },
        (payload) => {
          const { chatId, content, senderId } = payload.payload
          
          // Logic: 
          // 1. If I am the sender (shouldn't happen in this channel architecture, but safe guard) -> IGNORE
          if (senderId === userId) return

          // 2. If I am currently viewing THIS chat -> IGNORE
          const isViewingThisChat = pathname === `/matches/${chatId}`
          if (isViewingThisChat) return
          
          // 3. Otherwise: Mark as unread (with preview) and play sound.
          markAsUnread(chatId, content)
             
          // Play sound safely
          audioRef.current?.play().catch(() => {})
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, supabase, pathname, markAsUnread])

  useEffect(() => {
    if (!userId) return

    // Listen for NEW MATCHES where I am the TARGET
    // (Someone liked me, and it created a match condition)
    // However, the 'matches' table only stores single directional likes.
    // A match is a derived state.
    // Logic: If someone inserts a 'like' with target_id = ME, 
    // I should check if I already liked them.
    
    // Optimization: Since we can't easily check logic inside the subscriber efficiently without complex setup,
    // we can listen to INSERT on matches where target_id = ME.
    // Then we trigger a Server Action or client fetch to verify if it's a match.
    
    const channel = supabase
      .channel('global_matches')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'matches',
          filter: `target_id=eq.${userId}`, 
        },
        async (payload) => {
          if (payload.new.action === 'like') {
            // Someone liked me! Did I like them?
            const actorId = payload.new.actor_id
            
            // Check reciprocal like via RPC or simple query
            const { data: isMatch } = await supabase.rpc('are_users_matched', {
              user_a: userId,
              user_b: actorId
            })

            if (isMatch) {
              // Fetch profile info for the modal
              const { data: profile } = await supabase
                .from('profiles')
                .select('full_name')
                .eq('id', actorId)
                .single()
                
              setNewMatch({
                id: actorId,
                name: profile?.full_name || 'Someone'
              })
              
              // Refresh server components to update match lists
              router.refresh()
            }
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId, supabase, router])

  return (
    <Modal
      isOpen={!!newMatch}
      onClose={() => setNewMatch(null)}
      title="¡Nuevo Match! 🎉"
      className="text-center"
    >
      <div className="flex flex-col items-center gap-4 py-6">
        <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-2 animate-bounce">
          <Heart size={40} fill="currentColor" />
        </div>
        <p className="text-lg text-gray-600">
          ¡A <strong>{newMatch?.name}</strong> también le gustas!
        </p>
        <div className="w-full flex flex-col gap-2 mt-4">
           <Button fullWidth onClick={() => {
             setNewMatch(null)
             router.push(`/matches/${newMatch?.id}`)
           }}>
             Saludar
           </Button>
           <Button variant="ghost" fullWidth onClick={() => setNewMatch(null)}>
             Cerrar
           </Button>
        </div>
      </div>
    </Modal>
  )
}
