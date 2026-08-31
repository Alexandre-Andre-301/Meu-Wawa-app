import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useAuthStore } from "@/store/auth"
import { login } from "@/services/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

const loginSchema = z.object({
  identifier: z.string().min(1, "Identificador obrigatório"),
  password: z.string().min(6, "Senha obrigatória"),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const navigate = useNavigate()
  const { user, setAuth, setUser, logout } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>()

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true)
    try {
      const response = await login(data.identifier, data.password)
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
        // ok
      }
      if (response.role === "admin") navigate("/admin")
      else if (response.role === "driver") navigate("/driver")
      else navigate("/")
    } catch (err: any) {
      toast({
        title: "Erro de login",
        description: err.response?.data?.detail || "Utilizador ou senha inválidos",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="container mx-auto max-w-sm px-4 py-12">
      <h2 className="mb-4 text-2xl font-semibold">Entrar</h2>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          type="text"
          placeholder="Email ou telefone"
          name="identifier"
          {...register("identifier", { required: true })}
          disabled={isLoading}
        />
        {errors.identifier && (
          <p className="text-sm text-destructive">{errors.identifier.message}</p>
        )}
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
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Entrando..." : "Entrar"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground">
        Não tem conta? <a href="/register" className="underline text-primary">
          Registar motorista
        </a>
      </p>
    </div>
  )
}