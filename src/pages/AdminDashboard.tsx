import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { useAuthStore } from "@/store/auth"
import { useSocket } from "@/hooks/use-socket"
import UserManagementSidebar from "@/components/admin/UserManagementSidebar"
import { Button } from "@/components/ui/button"
import { getAdminStats, listAdminUsers } from "@/services/admin"
import type { AdminUser } from "@/services/admin"

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const queryClient = useQueryClient()

  const { data: users, isLoading: usersLoading, refetch } = useQuery<AdminUser[]>({
    queryKey: ["admin:users"],
    queryFn: async () => (await listAdminUsers()).users,
    enabled: user?.role === "admin",
  })

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["admin:stats"],
    queryFn: getAdminStats,
    enabled: user?.role === "admin",
  })

  // Recarrega a lista quando o socket avisa de uma criação
  const { on } = useSocket("/ws")
  useEffect(() => {
    const unsubscribe = on("user:created", () => {
      refetch()
      queryClient.invalidateQueries({ queryKey: ["admin:stats"] })
    })
    return unsubscribe
  }, [on, refetch, queryClient])

  if (user?.role !== "admin") return null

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
              <p className="text-muted-foreground text-sm">Total de utilizadores</p>
              <p className="text-2xl font-bold">{stats?.total_users || 0}</p>
            </div>
            <div className="bg-card p-4 rounded-xl">
              <p className="text-muted-foreground text-sm">Motoristas registados</p>
              <p className="text-2xl font-bold">{stats?.total_drivers || 0}</p>
            </div>
            <div className="bg-card p-4 rounded-xl">
              <p className="text-muted-foreground text-sm">Veículos ao serviço</p>
              <p className="text-2xl font-bold">
                {stats?.active_vehicles || 0}
                <span className="text-base font-normal text-muted-foreground">
                  {" "}
                  de {stats?.total_vehicles || 0}
                </span>
              </p>
            </div>
            <div className="bg-card p-4 rounded-xl">
              <p className="text-muted-foreground text-sm">Viagens ativas</p>
              <p className="text-2xl font-bold">
                {stats?.active_trips || 0}
                <span className="text-base font-normal text-muted-foreground">
                  {" "}
                  de {stats?.total_trips || 0}
                </span>
              </p>
            </div>
          </div>
        )}

        {/* Usuários Cadastrados */}
        <div className="bg-card p-6 rounded-xl mb-8">
          <h3 className="text-xl font-semibold mb-4">Utilizadores registados</h3>
          {usersLoading && <p>A carregar utilizadores...</p>}

          {!usersLoading && users && users.length === 0 && (
            <p className="text-muted-foreground">Nenhum utilizador registado.</p>
          )}

          {!usersLoading && users && users.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                  <tr>
                    <th scope="col">ID</th>
                    <th scope="col">E-mail / Telefone</th>
                    <th scope="col">Papel</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Motorista</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((row) => {
                    const driverInfo = row.driver_full_name
                      ? `${row.driver_full_name} (ID: ${row.driver_id})`
                      : "—"
                    return (
                      <tr key={row.id} className="border-b last:border-none">
                        <td className="font-medium">{row.id}</td>
                        <td>{row.email || row.phone}</td>
                        <td>
                          <span
                            className={
                              row.role === "admin"
                                ? "bg-gray-200 text-gray-800 px-2 py-1 rounded"
                                : row.role === "driver"
                                  ? "bg-blue-100 text-blue-800 px-2 py-1 rounded"
                                  : "bg-green-100 text-green-800 px-2 py-1 rounded"
                            }
                          >
                            {row.role}
                          </span>
                        </td>
                        <td>
                          <span
                            className={
                              row.status === "active"
                                ? "bg-green-100 text-green-800 px-2 py-1 rounded"
                                : row.status === "pending"
                                  ? "bg-yellow-100 text-yellow-800 px-2 py-1 rounded"
                                  : "bg-red-100 text-red-800 px-2 py-1 rounded"
                            }
                          >
                            {row.status}
                          </span>
                        </td>
                        <td>{driverInfo}</td>
                        <td>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-sm"
                            onClick={() => navigate(`/admin/user/${row.id}`)}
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
        </div>
      </div>
    </div>
  )
}