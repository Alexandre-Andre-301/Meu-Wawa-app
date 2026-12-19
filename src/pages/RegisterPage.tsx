import { useState, type ComponentProps } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useAuthStore } from "@/store/auth"
import { registerDriver } from "@/services/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"

const driverRegisterSchema = z.object({
  full_name: z.string().min(3, "Escreve o teu nome completo"),
  phone: z.string().min(9, "Telefone com pelo menos 9 dígitos"),
  email: z.union([z.literal(""), z.string().email("Email inválido")]),
  password: z.string().min(6, "A palavra-passe precisa de 6 caracteres"),
  document_number: z.string(),
  license_number: z.string(),
})

type DriverRegisterFormValues = z.infer<typeof driverRegisterSchema>

const stepOneFields = ["full_name", "phone", "email", "password"] as const

function Field({
  label,
  optional,
  error,
  ...props
}: ComponentProps<typeof Input> & { label: string; optional?: boolean; error?: string }) {
  return (
    <div>
      <label htmlFor={props.id} className="mb-1 block text-sm font-bold">
        {label}
        {optional && <span className="ml-1 font-normal text-muted-foreground">(opcional)</span>}
      </label>
      <Input {...props} />
      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  )
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)
  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<DriverRegisterFormValues>({
    resolver: zodResolver(driverRegisterSchema),
    defaultValues: {
      full_name: "",
      phone: "",
      email: "",
      password: "",
      document_number: "",
      license_number: "",
    },
  })

  const onSubmit = async (data: DriverRegisterFormValues) => {
    setIsLoading(true)
    try {
      // O backend usa EmailStr: uma string vazia dá 422, por isso os campos
      // opcionais vazios vão em vez disso em falta no pedido.
      const response = await registerDriver({
        ...data,
        email: data.email || undefined,
        document_number: data.document_number || undefined,
        license_number: data.license_number || undefined,
      })
      const token = response.access_token
      const role = response.role as "passenger" | "driver" | "admin"

      // O id tem de vir do backend: as páginas que falam em nome do motorista
      // precisam dele, e o registo ainda não mo devolve.
      let me: { id?: number; email?: string | null; phone?: string | null; status?: string } = {}
      try {
        me = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json())
      } catch {
        console.error("Não foi possível ler /auth/me depois do registo")
      }

      setAuth(token, {
        id: me.id ?? 0,
        email: me.email ?? data.email,
        phone: me.phone ?? data.phone,
        role,
        status: me.status ?? "pending",
      })

      if (role === "admin") navigate("/admin")
      else if (role === "driver") navigate("/driver")
      else navigate("/")
    } catch (err: unknown) {
      const detail =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined
      toast({
        title: "Erro no registo",
        description: detail || "Não foi possível registar o motorista.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="wawa-title text-3xl">Registar motorista</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="wawa-card">
        <div className="wawa-band">
          <span>Passo {step} de 2</span>
          <span>{step === 1 ? "Contacto" : "Habilitação"}</span>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex gap-2">
            <span className={`h-1.5 flex-1 ${step >= 1 ? "bg-wawa-ink" : "bg-muted"}`} />
            <span className={`h-1.5 flex-1 ${step >= 2 ? "bg-wawa-ink" : "bg-muted"}`} />
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Com estes dados entras na aplicação. O passageiro usa o serviço sem conta; o
                motorista precisa dela para iniciar viagens.
              </p>
              <Field
                id="full_name"
                label="Nome completo"
                autoComplete="name"
                disabled={isLoading}
                error={errors.full_name?.message}
                {...register("full_name")}
              />
              <Field
                id="phone"
                label="Telefone"
                inputMode="tel"
                placeholder="923000001"
                autoComplete="tel"
                disabled={isLoading}
                error={errors.phone?.message}
                {...register("phone")}
              />
              <Field
                id="email"
                label="Email"
                type="email"
                optional
                autoComplete="email"
                disabled={isLoading}
                error={errors.email?.message}
                {...register("email")}
              />
              <Field
                id="password"
                label="Palavra-passe"
                type="password"
                autoComplete="new-password"
                disabled={isLoading}
                error={errors.password?.message}
                {...register("password")}
              />
              <Button
                type="button"
                className="w-full"
                disabled={isLoading}
                onClick={() => {
                  void trigger(stepOneFields).then((ok) => ok && setStep(2))
                }}
              >
                Continuar
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Os documentos ficam guardados para a administração validar a conta. Sem eles o
                registo também acontece, mas fica pendente.
              </p>
              <Field
                id="document_number"
                label="Nº do documento de identificação"
                optional
                disabled={isLoading}
                {...register("document_number")}
              />
              <Field
                id="license_number"
                label="Nº da carta de condução"
                optional
                disabled={isLoading}
                {...register("license_number")}
              />
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  disabled={isLoading}
                  onClick={() => setStep(1)}
                >
                  Voltar
                </Button>
                <Button type="submit" className="flex-1" disabled={isLoading}>
                  {isLoading ? "A registar…" : "Registar"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </form>

      <p className="text-sm text-muted-foreground">
        Já tens conta?{" "}
        <Link to="/login" className="font-bold text-wawa-red">
          Entrar
        </Link>
      </p>
    </div>
  )
}
