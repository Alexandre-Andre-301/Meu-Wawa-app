import { useState, type ComponentProps } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useAuthStore } from "@/store/auth"
import { registerDriver, registerPassenger } from "@/services/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"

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

const blankEmail = z.union([z.literal(""), z.string().email("Email inválido")])

const passengerSchema = z
  .object({
    phone: z.union([z.literal(""), z.string().min(9, "Telefone com pelo menos 9 dígitos")]),
    email: blankEmail,
    password: z.string().min(6, "A palavra-passe precisa de 6 caracteres"),
  })
  .refine((values) => values.phone !== "" || values.email !== "", {
    message: "Dá um telefone ou um email para poderes entrar depois",
    path: ["phone"],
  })

type PassengerFormValues = z.infer<typeof passengerSchema>

const driverSchema = z.object({
  full_name: z.string().min(3, "Escreve o teu nome completo"),
  phone: z.string().min(9, "Telefone com pelo menos 9 dígitos"),
  email: blankEmail,
  password: z.string().min(6, "A palavra-passe precisa de 6 caracteres"),
  document_number: z.string(),
  license_number: z.string(),
})

type DriverFormValues = z.infer<typeof driverSchema>

const stepOneFields = ["full_name", "phone", "email", "password"] as const

type MePayload = {
  id?: number
  email?: string | null
  phone?: string | null
  status?: string
}

async function readMe(token: string): Promise<MePayload> {
  try {
    const response = await fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
    return response.ok ? ((await response.json()) as MePayload) : {}
  } catch {
    return {}
  }
}

function PassengerForm() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PassengerFormValues>({
    resolver: zodResolver(passengerSchema),
    defaultValues: { phone: "", email: "", password: "" },
  })

  const onSubmit = async (data: PassengerFormValues) => {
    setIsLoading(true)
    try {
      const response = await registerPassenger({
        phone: data.phone || undefined,
        email: data.email || undefined,
        password: data.password,
      })
      const me = await readMe(response.access_token)
      setAuth(response.access_token, {
        id: me.id ?? 0,
        email: me.email ?? data.email,
        phone: me.phone ?? data.phone,
        role: "passenger",
        status: me.status ?? "active",
      })
      toast({
        title: "Conta criada",
        description: "Já procuras rotas. As viagens favoritas guardam-se a partir de agora.",
      })
      navigate("/")
    } catch (err: unknown) {
      toast({
        title: "Não foi possível criar a conta",
        description: errorDetail(err) || "Tenta outro telefone ou email.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="wawa-card">
      <div className="wawa-band">
        <span>Passageiro</span>
        <span>1 de 1</span>
      </div>
      <div className="space-y-4 p-5">
        <p className="text-sm text-muted-foreground">
          Para procurar rotas nem precisas de conta. Com conta guardas as tuas rotas favoritas e
          vês onde anda o wawa.
        </p>
        <Field
          id="passenger-phone"
          label="Telefone"
          inputMode="tel"
          placeholder="923000001"
          autoComplete="tel"
          disabled={isLoading}
          error={errors.phone?.message}
          {...register("phone")}
        />
        <Field
          id="passenger-email"
          label="Email"
          type="email"
          optional
          autoComplete="email"
          disabled={isLoading}
          error={errors.email?.message}
          {...register("email")}
        />
        <Field
          id="passenger-password"
          label="Palavra-passe"
          type="password"
          autoComplete="new-password"
          disabled={isLoading}
          error={errors.password?.message}
          {...register("password")}
        />
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? "A criar…" : "Criar conta de passageiro"}
        </Button>
      </div>
    </form>
  )
}

function errorDetail(err: unknown) {
  if (err && typeof err === "object" && "response" in err) {
    const detail = (err as { response?: { data?: { detail?: unknown } } }).response?.data?.detail
    if (typeof detail === "string") return detail
  }
  return undefined
}

function DriverForm() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((state) => state.setAuth)
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [step, setStep] = useState<1 | 2>(1)
  const {
    register,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<DriverFormValues>({
    resolver: zodResolver(driverSchema),
    defaultValues: {
      full_name: "",
      phone: "",
      email: "",
      password: "",
      document_number: "",
      license_number: "",
    },
  })

  const onSubmit = async (data: DriverFormValues) => {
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
      const me = await readMe(response.access_token)
      setAuth(response.access_token, {
        id: me.id ?? 0,
        email: me.email ?? data.email,
        phone: me.phone ?? data.phone,
        role: "driver",
        status: me.status ?? "pending",
      })
      navigate("/driver")
    } catch (err: unknown) {
      toast({
        title: "Erro no registo",
        description: errorDetail(err) || "Não foi possível registar o motorista.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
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
              O motorista precisa de conta para iniciar viagens e aparece na lista da administração
              para ser aprovado.
            </p>
            <Field
              id="driver-full-name"
              label="Nome completo"
              autoComplete="name"
              disabled={isLoading}
              error={errors.full_name?.message}
              {...register("full_name")}
            />
            <Field
              id="driver-phone"
              label="Telefone"
              inputMode="tel"
              placeholder="923000001"
              autoComplete="tel"
              disabled={isLoading}
              error={errors.phone?.message}
              {...register("phone")}
            />
            <Field
              id="driver-email"
              label="Email"
              type="email"
              optional
              autoComplete="email"
              disabled={isLoading}
              error={errors.email?.message}
              {...register("email")}
            />
            <Field
              id="driver-password"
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
              id="driver-document"
              label="Nº do documento de identificação"
              optional
              disabled={isLoading}
              {...register("document_number")}
            />
            <Field
              id="driver-license"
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
  )
}

export default function RegisterPage() {
  const [params, setParams] = useSearchParams()
  const kind = params.get("tipo") === "motorista" ? "driver" : "passenger"

  const setKind = (next: "passenger" | "driver") => {
    if (next === "passenger") setParams({}, { replace: true })
    else setParams({ tipo: "motorista" }, { replace: true })
  }

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="wawa-title text-3xl">Criar conta</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Passageiros e motoristas entram pelo mesmo sítio, mas o que cada um faz depois é
          diferente.
        </p>
      </section>

      <div className="grid grid-cols-2 border-2 border-wawa-ink">
        {(
          [
            { value: "passenger", label: "Passageiro" },
            { value: "driver", label: "Motorista" },
          ] as const
        ).map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setKind(option.value)}
            aria-pressed={kind === option.value}
            className={cn(
              "py-3 text-sm font-bold uppercase tracking-wide",
              kind === option.value
                ? "bg-wawa-ink text-white"
                : "bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {kind === "passenger" ? <PassengerForm /> : <DriverForm />}

      <p className="text-sm text-muted-foreground">
        Já tens conta?{" "}
        <Link to="/login" className="font-bold text-wawa-red">
          Entrar
        </Link>
      </p>
    </div>
  )
}
