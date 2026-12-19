import { api } from "@/lib/api"

export interface AdminUser {
  id: number
  email: string | null
  phone: string | null
  role: string
  status: string
  driver_id: number | null
  driver_full_name: string | null
}

export interface AdminUsersResponse {
  users: AdminUser[]
  total: number
}

export interface AdminStats {
  total_users: number
  total_drivers: number
  total_vehicles: number
  active_vehicles: number
  total_trips: number
  active_trips: number
  pending_drivers: number
}

export async function listAdminUsers(): Promise<AdminUsersResponse> {
  const { data } = await api.get<AdminUsersResponse>("admin/users")
  return data
}

export async function getAdminStats(): Promise<AdminStats> {
  const { data } = await api.get<AdminStats>("admin/stats")
  return data
}
