import { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useAuthStore } from "@/store/auth"
import { api } from "@/lib/api"
import { useQuery, useMutation } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"
import { useSocket } from "@/hooks/use-socket"
import { z } from "zod"
import UserManagementSidebar from "@/components/admin/UserManagementSidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const { toast } = useToast()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Schemas Zod para mutações
  const createPassengerSchema = z.object({
    email: z.string().email("Email inválido").optional(),
    phone: z.string().min(9, "Telefone inválido").optional(),
  })

  type CreatePassengerFormValues = z.infer<typeof createPassengerSchema>

  const createDriverSchema = z.object({
    full_name: z.string().min(3, "Nome completo obrigatório"),
    phone: z.string().min(9, "Telefone obrigatório"),
    email: z.string().email("Email inválido").optional(),
    document_number: z.string().optional(),
    license_number: z.string().optional(),
  })

  type CreateDriverFormValues = z.infer<typeof createDriverSchema>

  // Verificar se é admin
  if (user?.role !== "admin") {
    navigate("/")
    return null
  }

  // Query users
  const { data: users, isLoading: usersLoading, refetch } = useQuery({
    queryKey: ["admin:users"],
    queryFn: async () => {
      const res = await api.get("admin/users")
      return res.data
    },
    enabled: user?.role === "admin",
  })

  // Query stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["admin:stats"],
    queryFn: async () => {
      const res = await api.get("admin/stats")
      return res.data
    },
    enabled: user?.role === "admin",
  })

  // Mutation: create passenger
  const { mutate: createPassenger, isPending: createPassengerPending } = useMutation({
    mutationFn: (body: CreatePassengerFormValues) => {
      return api.post("/api/admin/create-passenger", body)
    },
  })

  // Mutation: create driver
  const { mutate: createDriver, isPending: createDriverPending } = useMutation({
    mutationFn: (body: CreateDriverFormValues) => {
      return api.post("/api/admin/create-driver", body)
    },
  })

  // Socket para atualizar lista em tempo real
  const { socket, emit, on, off } = useSocket("/ws")
  useEffect(() => {
    if (!user?.role?.includes("admin")) return

    on("user:created", () => {
      refetch()
    })

    return () => {
      off("user:created")
    }
  }, [user, refetch])

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-semibold">Painel Administrativo</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(true)}
            className="text-primary"
          >
            + Gerenciar
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="text-red-600 hover:text-red-800"
          >
            Sair
          </Button>
        </div>

        <UserManagementSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Estatísticas */}
        {!statsLoading && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-card p-4 rounded-xl">
              <p className="text-muted-foreground text-sm">Total de Usuários</p>
              <p className="text-2xl font-bold">{stats?.total_users || 0}</p>
            </div>
            <div className="bg-card p-4 rounded-xl">
              <p className="text-muted-foreground text-sm">Motoristas Cadastrados</p>
              <p className="text-2xl font-bold">{stats?.total_drivers || 0}</p>
            </div>
            <div className="bg-card p-4 rounded-xl">
              <p className="text-muted-foreground text-sm">Veículos Totais</p>
              <p className="text-2xl font-bold">{stats?.total_vehicles || 0}</p>
            </div>
            <div className="bg-card p-4 rounded-xl">
              <p className="text-muted-foreground text-sm">Viagens Totais</p>
              <p className="text-2xl font-bold">{stats?.total_trips || 0}</p>
            </div>
          </div>
        )}

        {/* Usuários Cadastrados */}
        <div className="bg-card p-6 rounded-xl mb-8">
          <h3 className="text-xl font-semibold mb-4">Usuários Cadastrados</h3>
          {usersLoading && <p>Carregando usuários...</p>}

          {!usersLoading && users && users.length === 0 && (
            <p className="text-muted-foreground">Nenhum usuário cadastrado.</p>
          )}

          {!usersLoading && users && users.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">Email/Tel</th>
                    <th scope="col">Papel</th>
                    <th scope="col">Status</th>
                    <th scope="col">Motorista</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const driver = user.driver
                    const driverInfo = driver
                      ? `${driver.full_name} (ID: ${driver.id})`
                      : "—"
                    return (
                      <tr key={user.id} className="border-b last:border-none">
                        <td className="font-medium">{user.id}</td>
                        <td>{user.email || user.phone}</td>
                        <td>
                          <span
                            className={
                              user.role === "admin"
                                ? "bg-gray-200 text-gray-800 px-2 py-1 rounded"
                                : user.role === "driver"
                                  ? "bg-blue-100 text-blue-800 px-2 py-1 rounded"
                                  : "bg-green-100 text-green-800 px-2 py-1 rounded"
                            }
                          >
                            {user.role}
                          </span>
                        </td>
                        <td>
                          <span
                            className={
                              user.status === "active"
                                ? "bg-green-100 text-green-800 px-2 py-1 rounded"
                                : user.status === "pending"
                                  ? "bg-yellow-100 text-yellow-800 px-2 py-1 rounded"
                                  : "bg-red-100 text-red-800 px-2 py-1 rounded"
                            }
                          >
                            {user.status}
                          </span>
                        </td>
                        <td>{driverInfo}</td>
                        <td>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-sm"
                            onClick={() => navigate(`/admin/user/${user.id}`)}
                          >
                            Ver Detalhes
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!usersLoading && users && users.length === 0 && (
            <p className="text-muted-foreground">Nenhum usuário cadastrado.</p>
          )}
        </div>

        {/* Seção: Criar Novo Usuário */}
        <div className="bg-card p-6 rounded-xl">
          <h3 className="text-xl font-semibold mb-4">Criar Novo Usuário</h3>

          {/* Formulário Passageiro */}
          <div className="mb-4">
            <h4 className="font-medium mb-2">Criar Passageiro</h4>
            <Input
              type="email"
              placeholder="Email"
              name="email"
              disabled={createPassengerPending}
            />
            <Input
              type="text"
              placeholder="Telefone (opcional)"
              name="phone"
              disabled={createPassengerPending}
            />
            <Button
              disabled={createPassengerPending}
              className="w-full"
              onClick={() => {
                createPassenger({ email: "", phone: "" })
              }}
            >
              {createPassengerPending ? "Criando..." : "Criar Passageiro"}
            </Button>
          </div>

          {/* Formulário Motorista */}
          <div className="mb-4">
            <h4 className="font-medium mb-2">Criar Motorista</h4>
            <Input
              type="text"
              placeholder="Nome Completo"
              name="full_name"
              disabled={createDriverPending}
            />
            <Input
              type="email"
              placeholder="Email (opcional)"
              name="email"
              disabled={createDriverPending}
            />
            <Input
              type="text"
              placeholder="Telefone (obrigatório)"
              name="phone"
              disabled={createDriverPending}
            />
            <Input
              type="text"
              placeholder="Documento (opcional)"
              name="document_number"
              disabled={createDriverPending}
            />
            <Input
              type="text"
              placeholder="CNH (opcional)"
              name="license_number"
              disabled={createDriverPending}
            />
            <Button
              disabled={createDriverPending}
              className="w-full"
              onClick={() => {
                createDriver({
                  full_name: "",
                  email: "",
                  phone: "",
                  document_number: "",
                  license_number: "",
                })
              }}
            >
              {createDriverPending ? "Criando..." : "Criar Motorista"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}