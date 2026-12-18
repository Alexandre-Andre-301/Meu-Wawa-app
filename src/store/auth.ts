import { create } from "zustand"
import { persist } from "zustand/middleware"
import { api } from "@/lib/api"

interface AuthUser {
  id: number
  email: string | null
  phone: string | null
  role: "passenger" | "driver" | "admin"
  status: string
}

interface FavoriteRoute {
  id: number
  route_id: number
  name: string
  origin: string
  destination: string
}

interface AuthState {
  token: string | null
  user: AuthUser | null
  setAuth: (token: string, user: AuthUser) => void
  setUser: (user: AuthUser) => void
  logout: () => void
  canAccess: (role: "passenger" | "driver" | "admin") => boolean
  favoriteRoutes: FavoriteRoute[]
  setFavoriteRoutes: (routes: FavoriteRoute[]) => void
  toggleFavorite: (routeId: number, routeName: string, origin: string, destination: string) => void
  clearFavorites: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      favoriteRoutes: [],
      setAuth: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      logout: () => set({ token: null, user: null }),
      setFavoriteRoutes: (routes) => set({ favoriteRoutes: routes }),
      toggleFavorite: async (routeId: number, routeName: string) => {
        const user = get().user
        if (!user) return

        const existingIndex = get().favoriteRoutes.findIndex(
          (f) => f.route_id === routeId
        )
        
        if (existingIndex >= 0) {
          // Remove from favorites
          const { data } = await api.delete<{ success: boolean }>(
            `/favorites/${routeId}`
          )
          if (data.success) {
            set((state) => ({
              favoriteRoutes: state.favoriteRoutes.filter(
                (f) => f.route_id !== routeId
              ),
            }))
          }
        } else {
          // Add to favorites
          const { data } = await api.post<{ success: boolean }>(
            "/favorites",
            { routeId }
          )
          if (data.success) {
            const newFavorite: FavoriteRoute = {
              id: Date.now(),
              route_id: routeId,
              name: routeName,
              origin: "",
              destination: "",
            }
            set((state) => ({
              favoriteRoutes: [...state.favoriteRoutes, newFavorite],
            }))
          }
        }
      },
      clearFavorites: () => set({ favoriteRoutes: [] }),
      canAccess: (role: "passenger" | "driver" | "admin") => {
        const user = get().user
        return user?.role === role
      },
    }),
    {
      name: "meu_wawa_auth",
    }
  )
)