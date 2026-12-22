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

export async function addFavoriteRoute(routeId: number): Promise<{ message: string; route_id: number }> {
  const { data } = await api.post<{ message: string; route_id: number }>(`favorites/${routeId}`)
  return data
}

export async function removeFavoriteRoute(routeId: number): Promise<{ message: string; route_id: number }> {
  const { data } = await api.delete<{ message: string; route_id: number }>(`favorites/${routeId}`)
  return data
}

export async function listFavoriteRoutes(): Promise<FavoriteRoutesResponse> {
  const { data } = await api.get<FavoriteRoutesResponse>(`favorites`)
  return data
}