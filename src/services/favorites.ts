import { api } from "@/lib/api"

export interface FavoriteRoute {
  id: number
  route_id: number
  name: string
  origin: string
  destination: string
  description: string | null
}

export interface FavoriteRoutesResponse {
  favorites: FavoriteRoute[]
  total: number
}

export async function addFavoriteRoute(routeId: number): Promise<{ message: string; routeId: number }> {
  const { data } = await api.post<{ message: string; routeId: number }>(`favorites/${routeId}`)
  return data
}

export async function removeFavoriteRoute(routeId: number): Promise<{ message: string; routeId: number }> {
  const { data } = await api.delete<{ message: string; routeId: number }>(`favorites/${routeId}`)
  return data
}

export async function listFavoriteRoutes(): Promise<FavoriteRoutesResponse> {
  const { data } = await api.get<FavoriteRoutesResponse>(`favorites`)
  return data
}

export async function isRouteFavorite(routeId: number): Promise<boolean> {
  try {
    const { data } = await api.get<{ isFavorite: boolean }>(`favorites/check/${routeId}`)
    return data.isFavorite
  } catch {
    return false
  }
}