import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store/auth"
import { useToast } from "@/hooks/use-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface UserManagementSidebarProps {
  open: boolean
  onClose: () => void
}

interface TokenResponse {
  access_token: string
  role: string
}

export function UserManagementSidebar({
  open,
  onClose,
}: UserManagementSidebarProps) {
  const { user } = useAuthStore()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [passengerEmail, setPassengerEmail] = useState("")
  const [passengerPhone, setPassengerPhone] = useState("")
  const [driverFullName, setDriverFullName] = useState("")
  const [driverPhone, setDriverPhone] = useState("")

  const onCreated = (label: string) => {
    queryClient.invalidateQueries({ queryKey: ["admin:users"] })
    queryClient.invalidateQueries({ queryKey: ["admin:stats"] })
    toast({ title: "Utilizador criado", description: label })
    onClose()
  }

  const createPassenger = useMutation({
    mutationFn: (body: { email?: string; phone?: string }) =>
      api.post<TokenResponse>("auth/passenger/register", body),
    onSuccess: () => onCreated(passengerEmail || passengerPhone),
    onError: (error: unknown) =>
      toast({
        title: "Não foi possível criar o passageiro",
        description: apiError(error),
        variant: "destructive",
      }),
  })

  const createDriver = useMutation({
    mutationFn: (body: { full_name: string; phone: string }) =>
      api.post<TokenResponse>("auth/driver/register", body),
    onSuccess: () => onCreated(driverFullName),
    onError: (error: unknown) =>
      toast({
        title: "Não foi possível criar o motorista",
        description: apiError(error),
        variant: "destructive",
      }),
  })

  if (user?.role !== "admin" || !open) return null

  const passengerReady = Boolean(passengerEmail || passengerPhone.length >= 9)
  const driverReady = driverFullName.length >= 3 && driverPhone.length >= 9

  return (
    <div className="bg-background border-r p-6 max-w-sm">
      <h3 className="text-sm font-medium text-muted-foreground mb-4">
        Gestão de utilizadores
      </h3>

      <div className="mb-4 p-3 bg-card rounded-xl border border-border">
        <h4 className="font-medium text-xs text-muted-foreground mb-2">
          Criar passageiro
        </h4>
        <Input
          type="email"
          placeholder="Email"
          value={passengerEmail}
          onChange={(event) => setPassengerEmail(event.target.value)}
          disabled={createPassenger.isPending}
        />
        <Input
          type="tel"
          placeholder="Telefone (912 345 678)"
          value={passengerPhone}
          onChange={(event) => setPassengerPhone(event.target.value)}
          disabled={createPassenger.isPending}
        />
        <p className="text-xs text-muted-foreground mt-2 mb-2">
          {passengerReady
            ? "A conta fica activa sem aprovação."
            : "Indica email ou telefone para criar."}
        </p>
        <Button
          disabled={!passengerReady || createPassenger.isPending}
          className="w-full"
          onClick={() =>
            createPassenger.mutate({
              email: passengerEmail || undefined,
              phone: passengerPhone || undefined,
            })
          }
        >
          {createPassenger.isPending ? "A criar…" : "Criar passageiro"}
        </Button>
      </div>

      <div className="mt-4 p-3 bg-card rounded-xl border border-border">
        <h4 className="font-medium text-xs text-muted-foreground mb-2">
          Criar motorista
        </h4>
        <Input
          type="text"
          placeholder="Nome completo"
          value={driverFullName}
          onChange={(event) => setDriverFullName(event.target.value)}
          disabled={createDriver.isPending}
        />
        <Input
          type="tel"
          placeholder="Telefone (obrigatório)"
          value={driverPhone}
          onChange={(event) => setDriverPhone(event.target.value)}
          disabled={createDriver.isPending}
        />
        <p className="text-xs text-muted-foreground mt-2 mb-2">
          {driverReady
            ? `Regista ${driverFullName} como motorista.`
            : "Nome com 3 letras e telefone com 9 dígitos."}
        </p>
        <Button
          disabled={!driverReady || createDriver.isPending}
          className="w-full"
          onClick={() =>
            createDriver.mutate({
              full_name: driverFullName,
              phone: driverPhone,
            })
          }
        >
          {createDriver.isPending ? "A criar…" : "Criar motorista"}
        </Button>
      </div>
    </div>
  )
}

function apiError(error: unknown): string {
  if (error && typeof error === "object" && "response" in error) {
    const detail = (error as { response?: { data?: { detail?: unknown } } })
      .response?.data?.detail
    if (typeof detail === "string") return detail
    if (Array.isArray(detail) && detail.length) return "Os dados não são válidos"
  }
  return "Erro ao criar utilizador"
}

export default UserManagementSidebar
