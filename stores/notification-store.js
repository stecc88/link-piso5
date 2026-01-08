'use client'

import { create } from 'zustand'

export const useNotificationStore = create((set, get) => ({
  unreadChats: {}, // { [chatId]: { count: number, preview: string } }
  
  markAsUnread: (chatId, content) => set((state) => {
    const preview = content ? (content.length > 40 ? content.slice(0, 40) + '...' : content) : 'Nuevo mensaje'
    const currentChat = state.unreadChats[chatId]
    const newCount = (currentChat?.count || 0) + 1
    
    return {
      unreadChats: { 
        ...state.unreadChats, 
        [chatId]: { count: newCount, preview } 
      }
    }
  }),
  
  markAsRead: (chatId) => set((state) => {
    const newUnread = { ...state.unreadChats }
    delete newUnread[chatId]
    return { unreadChats: newUnread }
  }),
  
  // Selectors
  hasUnread: () => Object.keys(get().unreadChats).length > 0,
  
  getTotalUnreadCount: () => Object.values(get().unreadChats).reduce((acc, chat) => acc + chat.count, 0)
}))
