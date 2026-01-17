'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/lib/utils'
import { useNotificationStore } from '@/stores/notification-store'
import Image from 'next/image'

export function ChatList({ initialChats, currentUserId }) {
  const [chats, setChats] = useState(initialChats)
  const supabase = createClient()
  
  // Global Unread State
  const unreadChats = useNotificationStore(state => state.unreadChats)

  // Realtime List Updates (Broadcast or DB Changes)
  useEffect(() => {
    if (!currentUserId) return

    const channel = supabase
      .channel(`user_notifications:${currentUserId}`)
      .on(
        'broadcast',
        { event: 'new_message_notification' },
        (payload) => {
          const { chatId, content, timestamp } = payload.payload
          
          setChats((prevChats) => {
            const chatIndex = prevChats.findIndex(c => c.chat_id === chatId)
            
            if (chatIndex === -1) {
              return prevChats
            }

            const updatedChat = { 
              ...prevChats[chatIndex],
              last_message: content,
              timestamp: timestamp
            }
            
            return [
              updatedChat,
              ...prevChats.slice(0, chatIndex),
              ...prevChats.slice(chatIndex + 1)
            ]
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, currentUserId])

  if (chats.length === 0) {
    return (
      <div className="text-center text-gray-500 mt-10">
        <p>Aún no tienes chats.</p>
        <p className="text-sm">¡Haz match para empezar a hablar!</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {chats.map(chat => {
        const notification = unreadChats[chat.chat_id]
        const isUnread = !!notification?.unread
        const previewText = notification?.preview || chat.last_message || "Toca para chatear"
        
        return (
        <Link key={chat.chat_id} href={`/matches/${chat.chat_id}`}>
          <Card className={cn(
            "flex items-center p-3 gap-4 transition-all cursor-pointer border-l-4",
            isUnread 
              ? "bg-blue-50 border-l-blue-600 shadow-sm" 
              : "hover:bg-gray-50 border-l-transparent"
          )}>
             <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600 overflow-hidden shrink-0">
                {chat.partner_avatar ? (
                  <Image src={chat.partner_avatar} alt={chat.partner_name || 'Avatar'} width={48} height={48} className="w-full h-full object-cover" />
                ) : (
                  chat.partner_name?.[0]
                )}
             </div>
             <div className="flex-1 min-w-0">
               <div className="flex justify-between items-baseline">
                 <h3 className={cn(
                   "font-semibold truncate",
                   isUnread ? "text-gray-900" : "text-gray-700"
                 )}>
                   {chat.partner_name}
                 </h3>
                 {chat.timestamp && (
                    <span className={cn(
                      "text-[10px]",
                      isUnread ? "text-blue-600 font-bold" : "text-gray-400"
                    )}>
                      {new Date(chat.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                 )}
               </div>
               <p className={cn(
                 "text-xs truncate",
                 isUnread ? "text-blue-700 font-bold" : "text-gray-500 font-medium"
               )}>
                 {previewText}
               </p>
             </div>
             {isUnread && (
               <span className="relative flex h-2 w-2 shrink-0"> 
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" /> 
                 <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" /> 
               </span> 
             )}
          </Card>
        </Link>
      )})}
    </div>
  )
}
