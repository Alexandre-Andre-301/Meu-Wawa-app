import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useAuthStore } from "@/store/auth"
import { registerDriver } from "@/services/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

const driverRegisterSchema = z.object({
  full_name: z.string().min(3, "Nome completo obrigatório"),
  phone: z.string().min(9, "Telefone obrigatório"),
  email: z.string().email().optional(),
  password: z.string().min(6, "Senha obrigatória"),
  document_number: z.string().optional(),
  license_number: z.string().optional(),
})

type DriverRegisterFormValues = z.infer<typeof driverRegisterSchema>

export default function RegisterPage() {
  const navigate = useNavigate()
  const { setAuth, setUser } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DriverRegisterFormValues>()

  const onSubmit = async (data: DriverRegisterFormValues) => {
    setIsLoading(true)
    try {
      const response = await registerDriver(data)
      setAuth(response.access_token, {
        id: 1,
        email: "",
        phone: "",
        role: response.role as "passenger" | "driver" | "admin",
        status: "active",
      })
      try {
        const me = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${response.access_token}` },
        }).then((r) => r.json())
        setUser({
          id: me.id || 1,
          email: me.email ?? "",
          phone: me.phone ?? "",
          role: response.role as "passenger" | "driver" | "admin",
          status: me.status ?? "active",
        })
      } catch (e) {
        setUser({
          id: 1,
          email: "",
          phone: "",
          role: response.role,
          status: "active",
        })
      }
      if (response.role === "admin") navigate("/admin")
      else if (response.role === "driver") navigate("/driver")
      else navigate("/")
    } catch (err: any) {
      toast({
        title: "Erro no registo",
        description: err.response?.data?.detail || "Erro ao registar motorista",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="container mx-auto max-w-sm px-4 py-12">
      <h2 className="mb-4 text-2xl font-semibold">Registar motorista</h2>
      <p className="text-muted-foreground mb-6">
        O registo de motorista é obrigatório para operar na plataforma. Passageiros
        podem usar o serviço sem conta (apenas para pesquisar rotas).
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          type="text"
          placeholder="Nome completo"
          name="full_name"
          {...register("full_name", { required: true })}
          disabled={isLoading}
        />
        {errors.full_name && (
          <p className="text-sm text-destructive">{errors.full_name.message}</p>
        )}
        <Input
          type="text"
          placeholder="Telefone (ex: 923000001)"
          name="phone"
          {...register("phone", { required: true, minLength: 9 })}
          disabled={isLoading}
        />
        {errors.phone && (
          <p className="text-sm text-destructive">{errors.phone.message}</p>
        )}
        <Input
          type="email"
          placeholder="Email (opcional)"
          name="email"
          {...register("email")}
          disabled={isLoading}
        />
        <Input
          type="password"
          placeholder="Senha"
          name="password"
          {...register("password", { required: true, minLength: 6 })}
          disabled={isLoading}
        />
        {errors.password && (
          <p className="text-sm text-destructive">{errors.password.message}</p>
        )}
        <Input
          type="text"
          placeholder="Número do documento (opcional)"
          name="document_number"
          {...register("document_number")}
          disabled={isLoading}
        />
        <Input
          type="text"
          placeholder="Número da carta de condução (opcional)"
          name="license_number"
          {...register("license_number")}
          disabled={isLoading}
        />
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Registar..." : "Registar motorista"}
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        Passageiros podem pesquisar rotas sem se registar. A conta de motorista
        permite iniciar viagens, ver histórico e partilhar localização.
      </p>
    </div>
  )
}