'use client'

import { usePathname } from 'next/navigation'
import { BottomNav } from '@/components/ui/bottom-nav'
import { RealtimeListener } from '@/components/features/realtime-listener'
import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'

export function AppLayout({ children }) {
  const pathname = usePathname()
  const [userId, setUserId] = useState(null)
  
  // Logic: Show BottomNav only if NOT in auth routes
  const shouldShowNav = !pathname.startsWith('/login') && !pathname.startsWith('/auth')

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      setUserId(user?.id)
    }
    fetchUser()
  }, [])

  return (
    <>
      <div className={shouldShowNav ? "pb-20" : ""}>
        {children}
      </div>
      {shouldShowNav && <BottomNav />}
      {shouldShowNav && userId && <RealtimeListener userId={userId} />}
    </>
  )
}
