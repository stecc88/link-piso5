'use client'
import { Home, MessageCircle, User } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useNotificationStore } from '@/stores/notification-store'

export function BottomNav() {
  const pathname = usePathname()
  const totalUnreadCount = useNotificationStore(state => state.getTotalUnreadCount())

  const links = [
    { href: '/', icon: Home, label: 'Explorar' },
    { href: '/matches', icon: MessageCircle, label: 'Chats', badge: totalUnreadCount > 0 },
    { href: '/profile', icon: User, label: 'Perfil' },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white pb-safe">
      <div className="flex h-16 items-center justify-around px-4">
        {links.map(({ href, icon: Icon, label, badge }) => {
          const isActive = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center space-y-1 text-xs font-medium transition-colors relative",
                isActive 
                  ? "text-blue-600" 
                  : "text-gray-500 hover:text-gray-900"
              )}
            >
              <div className="relative">
                <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                {badge && (
                  <span 
                    className="absolute -top-1 -right-1 flex h-3 w-3"
                    aria-label="Mensajes nuevos"
                  >
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                  </span>
                )}
              </div>
              <span>{label}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
