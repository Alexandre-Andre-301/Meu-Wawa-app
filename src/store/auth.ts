import { create } from "zustand"
import { persist } from "zustand/middleware"

interface AuthUser {
  id: number
  email: string | null
  phone: string | null
  role: "passenger" | "driver" | "admin"
  status: string
}

interface AuthState {
  token: string | null
  user: AuthUser | null
  setAuth: (token: string, user: AuthUser) => void
  setUser: (user: AuthUser) => void
  logout: () => void
  canAccess: (role: "passenger" | "driver" | "admin") => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      logout: () => set({ token: null, user: null }),
      canAccess: (role) => {
        const user = get().user
        return user?.role === role
      },
    }),
    {
      name: "meu_wawa_auth",
    }
  )
)