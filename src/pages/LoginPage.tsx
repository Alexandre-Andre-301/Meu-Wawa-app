import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useAuthStore } from "@/store/auth"
import { login } from "@/services/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"

const loginSchema = z.object({
  identifier: z.string().min(1, "Identificador obrigatório"),
  password: z.string().min(6, "Senha obrigatória"),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth, setUser } = useAuthStore()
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
          id: me.id,
          email: me.email ?? "",
          phone: me.phone ?? "",
          role: response.role as "passenger" | "driver" | "admin",
          status: me.status ?? "active",
        })
      } catch {
        // o token ja esta gravado; /auth/me e so para encher o perfil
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
    <div className="mx-auto w-full max-w-sm">
      <div className="wawa-card">
        <div className="wawa-band wawa-band-red">
          <span className="text-base">Bem-vindo à Wawa</span>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5">
          <p className="text-sm text-muted-foreground">Aceda à sua conta</p>
          <div>
            <label className="mb-1 block text-sm font-bold">Número de Telemóvel</label>
            <div className="flex gap-2">
              <span className="flex h-11 items-center border-2 border-wawa-ink bg-muted px-3 text-sm font-bold">
                +244
              </span>
              <Input
                type="text"
                inputMode="tel"
                placeholder="9XX XXX XXX"
                {...register("identifier", { required: true })}
                disabled={isLoading}
              />
            </div>
            {errors.identifier && (
              <p className="mt-1 text-sm text-destructive">{errors.identifier.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold">Palavra-passe</label>
            <Input
              type="password"
              placeholder="••••••••"
              {...register("password", { required: true, minLength: 6 })}
              disabled={isLoading}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-destructive">{errors.password.message}</p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "A entrar..." : "Entrar"}
          </Button>
        </form>
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Ainda não tem conta?{" "}
        <a href="/register" className="font-bold text-primary underline underline-offset-4">
          Registe-se
        </a>
      </p>
    </div>
  )
}