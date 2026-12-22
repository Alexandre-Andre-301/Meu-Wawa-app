import { api } from "@/lib/api"

export interface TripPosition {
  trip_id: number
  latitude: number
  longitude: number
  progress: number
  next_stop: string
  length_km: number
  path: [number, number][]
  trip: {
    id: number
    status: string
    started_at: string | null
    vehicle: { id: number; plate: string; model: string; capacity: number } | null
    route: { id: number; name: string; origin: string; destination: string } | null
  }
}

export interface TripPositionsResponse {
  simulated: boolean
  speed_up: number
  method: string
  total: number
  positions: TripPosition[]
}

export async function listTripPositions(): Promise<TripPositionsResponse> {
  const { data } = await api.get<TripPositionsResponse>("trips/positions")
  return data
}
