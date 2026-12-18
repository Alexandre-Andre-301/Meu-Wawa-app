import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuthStore } from "@/store/auth"
import { useToast } from "@/hooks/use-toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMutation } from "@tanstack/react-query"
import { z } from "zod"
import { cn } from "@/lib/utils"

interface UserManagementSidebarProps {
  open: boolean
  onClose: () => void
}

export function UserManagementSidebar({ open, onClose }: UserManagementSidebarProps) {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { toast } = useToast()

  // Verificar se é admin
  if (user?.role !== "admin") {
    return onClose()
  }

  // Schema Zod para criar passageiro
  const createPassengerSchema = z.object({
    email: z.string().email("Email inválido").optional(),
    phone: z.string().min(9, "Telefone inválido").optional(),
  })

  type CreatePassengerFormValues = z.infer<typeof createPassengerSchema>

  // Schema Zod para criar motorista
  const createDriverSchema = z.object({
    full_name: z.string().min(3, "Nome completo obrigatório"),
    phone: z.string().min(9, "Telefone obrigatório"),
    email: z.string().email("Email inválido").optional(),
    document_number: z.string().optional(),
    license_number: z.string().optional(),
  })

  type CreateDriverFormValues = z.infer<typeof createDriverSchema>

  // Mutations
  const { mutate: createPassenger, isPending: createPassengerPending } = useMutation({
    mutationFn: (body: CreatePassengerFormValues) => {
      return api.post("/api/admin/create-passenger", body)
    },
  })

  const { mutate: createDriver, isPending: createDriverPending } = useMutation({
    mutationFn: (body: CreateDriverFormValues) => {
      return api.post("/api/admin/create-driver", body)
    },
  })

  const handleCreatePassenger = async (data: CreatePassengerFormValues) => {
    try {
      await createPassenger(data)
      toast({
        title: "Sucesso",
        description: "Passageiro criado com sucesso",
        variant: "default",
      })
      onClose()
    } catch (err: any) {
      toast({
        title: "Erro",
        description: err.response?.data?.detail || "Erro ao criar passageiro",
        variant: "destructive",
      })
    }
  }

  const handleCreateDriver = async (data: CreateDriverFormValues) => {
    try {
      await createDriver(data)
      toast({
        title: "Sucesso",
        description: "Motorista criado com sucesso",
        variant: "default",
      })
      onClose()
    } catch (err: any) {
      toast({
        title: "Erro",
        description: err.response?.data?.detail || "Erro ao criar motorista",
        variant: "destructive",
      })
    }
  }

  if (!open) return null

  return (
    <div className="bg-background border-r p-6 max-w-sm">
      <h3 className="text-sm font-medium text-muted-foreground mb-4">
        Gestão de Usuários
      </h3>

      {/* Criar Passageiro */}
      <div className="mb-4 p-3 bg-card rounded-xl border border-border">
        <h4 className="font-medium text-xs text-muted-foreground mb-2">
          Criar Passageiro
        </h4>
        <Input
          type="email"
          placeholder="Email"
          disabled={createPassengerPending}
        />
        <Input
          type="text"
          placeholder="Telefone (opcional)"
          disabled={createPassengerPending}
        />
        <Button
          disabled={createPassengerPending}
          className="w-full"
          onClick={() => handleCreatePassenger({ email: "", phone: "" })}
        >
          {createPassengerPending ? "Criando..." : "Criar Passageiro"}
        </Button>
      </div>

      {/* Criar Motorista */}
      <div className="mt-4 p-3 bg-card rounded-xl border border-border">
        <h4 className="font-medium text-xs text-muted-foreground mb-2">
          Criar Motorista
        </h4>
        <Input
          type="text"
          placeholder="Nome Completo"
          disabled={createDriverPending}
        />
        <Input
          type="email"
          placeholder="Email (opcional)"
          disabled={createDriverPending}
        />
        <Input
          type="text"
          placeholder="Telefone (obrigatório)"
          disabled={createDriverPending}
        />
        <Input
          type="text"
          placeholder="Documento (opcional)"
          disabled={createDriverPending}
        />
        <Input
          type="text"
          placeholder="CNH (opcional)"
          disabled={createDriverPending}
        />
        <Button
          disabled={createDriverPending}
          className="w-full"
          onClick={() => handleCreateDriver({ full_name: "", email: "", phone: "", document_number: "", license_number: "" })}
        >
          {createDriverPending ? "Criando..." : "Criar Motorista"}
        </Button>
      </div>
    </div>
  )
}

export default UserManagementSidebar