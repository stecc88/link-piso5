import { createClient } from '@/utils/supabase/server'
import { getMessages, getOrCreateChat } from '@/app/matches/actions'
import { ChatInterface } from '@/components/features/chat-interface'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import Image from 'next/image'

export default async function ChatPage({ params }) {
  const { id: chatIdOrUserId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // LOGIC: The URL parameter could be a ChatID or a UserID.
  // Ideally, URLs should be consistent.
  // IF we are coming from the LIST, it is a ChatID.
  // IF we are coming from a Profile/Match Modal, it might be a UserID.
  
  // Let's assume the ID in URL is the CHAT ID for consistency with the new schema.
  // BUT, we need to handle the case where we start a chat from a profile (where we only know UserID).
  // For simplicity in this migration:
  // We will assume the URL parameter is ALWAYS a CHAT ID.
  // The 'Match Modal' should call an action to 'getOrCreateChat' and then redirect to /matches/CHAT_ID.
  
  let chatId = chatIdOrUserId
  let partnerId = null
  let partnerProfile = null

  // 1. Fetch Chat Details to verify access and get partner ID
  const { data: chat, error } = await supabase
    .from('chats')
    .select('user_a, user_b')
    .eq('id', chatId)
    .single()

  if (error || !chat) {
      // Fallback: Maybe it's a User ID? Try to find a chat with this user
      // This is a safety net for old links or direct navigation
      const potentialChatId = await getOrCreateChat(chatIdOrUserId)
      if (potentialChatId) {
          return redirect(`/matches/${potentialChatId}`)
      }
      return <div>Chat no encontrado</div>
  }

  // 2. Determine Partner
  if (chat.user_a === user.id) partnerId = chat.user_b
  else if (chat.user_b === user.id) partnerId = chat.user_a
  else return <div>No autorizado</div>

  // 3. Get Partner Profile
  const { data: contact } = await supabase
    .from('profiles')
    .select('full_name, avatar_url')
    .eq('id', partnerId)
    .single()

  if (!contact) return <div>Usuario no encontrado</div>

  // 4. Get Messages
  const messages = await getMessages(chatId)

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Header */}
      <div className="h-16 border-b flex items-center px-4 sticky top-0 bg-white z-10">
        <Link href="/matches" className="mr-4 text-gray-500 hover:text-gray-900">
          <ArrowLeft size={24} />
        </Link>
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mr-3 font-bold text-blue-600 overflow-hidden">
           {contact.avatar_url ? (
             <Image src={contact.avatar_url} alt={contact.full_name || 'Avatar'} width={40} height={40} className="w-full h-full object-cover" />
           ) : (
             contact.full_name?.[0]
           )}
        </div>
        <h1 className="font-semibold text-lg">{contact.full_name}</h1>
      </div>

      {/* Chat Area */}
      <ChatInterface 
        initialMessages={messages} 
        chatId={chatId}
        currentUserId={user.id}
        partnerId={partnerId}
      />
    </div>
  )
}
