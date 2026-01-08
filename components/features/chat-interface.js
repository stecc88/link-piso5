'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Send } from 'lucide-react'
import { sendMessage } from '@/app/matches/actions'
import { createClient } from '@/utils/supabase/client'
import { useNotificationStore } from '@/stores/notification-store'

export function ChatInterface({ initialMessages, chatId, currentUserId, partnerId }) {
  const [messages, setMessages] = useState(initialMessages)
  const [newMessage, setNewMessage] = useState('')
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef(null)
  
  // SINGLETON: Supabase Client global
  const supabase = createClient()

  // Notification Store
  const markAsRead = useNotificationStore(state => state.markAsRead)

  // Clear unread on mount
  useEffect(() => {
    markAsRead(chatId)
  }, [chatId, markAsRead])

  // REFS: Persistencia de canales (Single Pipe)
  const chatChannelRef = useRef(null)
  const notifyChannelRef = useRef(null)
  
  // UX: Sound Initialization
  const audioRef = useRef(null)

  useEffect(() => {
    // Initialize sound once
    audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3')
    audioRef.current.volume = 0.5
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // LIFECYCLE: Montaje único del canal
  useEffect(() => {
    if (!currentUserId || !chatId) return

    // 1. Instanciación ÚNICA (Single Pipe)
    const chatChannel = supabase.channel(`room:${chatId}`)
    const notifyChannel = supabase.channel(`user_notifications:${partnerId}`)

    // 2. Guardar referencias
    chatChannelRef.current = chatChannel
    notifyChannelRef.current = notifyChannel

    // 3. Configurar Listeners (Recepción)
    chatChannel
      .on(
        'broadcast', 
        { event: 'new_message' }, 
        (payload) => {
          const msg = payload.payload
          
          // UX: Play Sound (Only if from partner)
          if (msg.sender_id !== currentUserId) {
            audioRef.current?.play().catch(() => {
               // Ignore autoplay errors
            })
          }

          setMessages(prev => {
             // DEDUPLICACIÓN: Crítica para evitar eco
             if (prev.some(m => m.id === msg.id)) return prev
             return [...prev, msg]
          })
        }
      )
      .subscribe()
    
    // El canal de notificación es solo de salida, pero debe suscribirse igual
    notifyChannel.subscribe()

    // 4. CLEANUP OBLIGATORIO
    return () => {
      supabase.removeChannel(chatChannel)
      supabase.removeChannel(notifyChannel)
      chatChannelRef.current = null
      notifyChannelRef.current = null
    }
  }, [supabase, chatId, currentUserId, partnerId])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!newMessage.trim() || isSending) return

    setIsSending(true)
    const content = newMessage.trim()
    const tempId = crypto.randomUUID()
    const timestamp = new Date().toISOString()
    
    const messagePayload = {
      id: tempId,
      chat_id: chatId,
      sender_id: currentUserId,
      content: content,
      created_at: timestamp
    }

    try {
      // 1. OPTIMISTIC UI
      setMessages(prev => [...prev, messagePayload])
      setNewMessage('')

      // 2. BROADCAST (Usando referencias existentes)
      if (chatChannelRef.current) {
        await chatChannelRef.current.send({
          type: 'broadcast',
          event: 'new_message',
          payload: messagePayload
        })
      }

      // 3. NOTIFICACIÓN (Usando referencias existentes)
      if (notifyChannelRef.current) {
        await notifyChannelRef.current.send({
          type: 'broadcast',
          event: 'new_message_notification',
          payload: {
            chatId,
            senderId: currentUserId,
            content: content,
            timestamp: timestamp
          }
        })
      }

      // 4. PERSISTENCIA ASYNC (DB)
      const result = await sendMessage(chatId, content)
      
      if (result?.error) {
        throw new Error(result.error)
      }
    } catch (error) {
      console.error('Send error:', error)
      alert('Error al guardar mensaje')
      // ROLLBACK en caso de fallo
      setMessages(prev => prev.filter(m => m.id !== tempId))
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isMe = msg.sender_id === currentUserId
          return (
            <div 
              key={msg.id} 
              className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`
                  max-w-[80%] rounded-2xl px-4 py-2 text-sm
                  ${isMe 
                    ? 'bg-blue-600 text-white rounded-br-none' 
                    : 'bg-gray-100 text-gray-800 rounded-bl-none'}
                `}
              >
                {msg.content}
              </div>
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-gray-100 bg-white flex gap-2">
        <Input 
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Escribe un mensaje..."
          className="rounded-full"
        />
        <Button 
          type="submit" 
          size="icon" 
          className="rounded-full w-11 h-11 shrink-0"
          disabled={!newMessage.trim() || isSending}
        >
          <Send size={20} />
        </Button>
      </form>
    </div>
  )
}
