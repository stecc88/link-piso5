import { createClient } from '@/utils/supabase/server'
import { getChats } from '@/app/matches/actions'
import { ChatList } from '@/components/features/chat-list'
import { redirect } from 'next/navigation'

export default async function MatchesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const chats = await getChats()

  return (
    <div className="p-4 max-w-md mx-auto min-h-screen pb-24">
      <h1 className="text-2xl font-bold mb-6">Tus Chats</h1>
      <ChatList initialChats={chats} currentUserId={user.id} />
    </div>
  )
}
