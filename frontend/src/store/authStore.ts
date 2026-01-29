import { create } from 'zustand'

interface User {
  id: number
  username: string
  email: string
  displayName: string
  avatarUrl?: string
}

interface Subscription {
  isActive: boolean
  planType: 'trial' | 'paid'
  endDate: Date | null
  daysRemaining: number | null
}

interface AuthState {
  user: User | null
  token: string | null
  subscription: Subscription | null
  setAuth: (user: User, token: string, subscription?: Subscription) => void
  setSubscription: (subscription: Subscription) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: (() => {
    const stored = localStorage.getItem('auth-storage')
    return stored ? JSON.parse(stored).user : null
  })(),
  token: (() => {
    const stored = localStorage.getItem('auth-storage')
    return stored ? JSON.parse(stored).token : null
  })(),
  subscription: (() => {
    const stored = localStorage.getItem('auth-storage')
    return stored ? JSON.parse(stored).subscription : null
  })(),
  setAuth: (user, token, subscription) => {
    const state = { user, token, subscription: subscription || null }
    localStorage.setItem('auth-storage', JSON.stringify(state))
    set(state)
  },
  setSubscription: (subscription) => {
    const stored = localStorage.getItem('auth-storage')
    const current = stored ? JSON.parse(stored) : {}
    const state = { ...current, subscription }
    localStorage.setItem('auth-storage', JSON.stringify(state))
    set({ subscription })
  },
  logout: () => {
    localStorage.removeItem('auth-storage')
    set({ user: null, token: null, subscription: null })
  },
}))

