import { api } from "@/lib/api"

export interface AuthUser {
  id: number
  email: string | null
  phone: string | null
  role: "passenger" | "driver" | "admin"
  status: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
  role: string
}

export async function login(
  identifier: string,
  password: string
): Promise<TokenResponse> {
  const { data } = await api.post<TokenResponse>("/auth/login", {
    identifier,
    password,
  })
  return data
}

export async function registerDriver(body: {
  full_name: string
  phone: string
  email?: string
  password: string
  document_number?: string
  license_number?: string
}): Promise<TokenResponse> {
  const { data } = await api.post<TokenResponse>(
    "/auth/driver/register",
    body
  )
  return data
}

export async function registerPassenger(body: {
  email?: string
  phone?: string
  password: string
}): Promise<TokenResponse> {
  const { data } = await api.post<TokenResponse>(
    "/auth/passenger/register",
    body
  )
  return data
}

export async function getMe(): Promise<AuthUser> {
  const { data } = await api.get<AuthUser>("/auth/me")
  return data
}
