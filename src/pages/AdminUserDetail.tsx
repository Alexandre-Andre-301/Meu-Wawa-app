import { Link, useParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"

import { listAdminUsers } from "@/services/admin"
import { Button } from "@/components/ui/button"

const roleLabel: Record<string, string> = {
  admin: "Administrador",
  driver: "Motorista",
  passenger: "Passageiro",
}

export default function AdminUserDetail() {
  const { userId } = useParams()
  const numericId = Number(userId)

  const { data: users, isLoading } = useQuery({
    queryKey: ["admin:users"],
    queryFn: async () => (await listAdminUsers()).users,
  })

  const row = users?.find((u) => u.id === numericId)

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Detalhe do utilizador</h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/admin">Voltar ao painel</Link>
          </Button>
        </div>

        {isLoading && <p className="text-muted-foreground">A carregar...</p>}

        {!isLoading && users && !row && (
          <div className="bg-card p-6 rounded-xl">
            <p className="font-medium">Utilizador {userId} não existe.</p>
            <p className="text-muted-foreground text-sm mt-1">
              Pode ter sido removido, ou o endereço foi escrito à mão. O painel
              lista apenas contas reais.
            </p>
          </div>
        )}

        {row && (
          <div className="bg-card p-6 rounded-xl">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted-foreground">ID</dt>
                <dd className="font-medium">{row.id}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Papel</dt>
                <dd className="font-medium">{roleLabel[row.role] ?? row.role}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Contacto</dt>
                <dd className="font-medium">
                  {row.email ?? row.phone ?? "sem contacto registado"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Estado</dt>
                <dd className="font-medium">{row.status}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Ficha de motorista</dt>
                <dd className="font-medium">
                  {row.driver_full_name
                    ? `${row.driver_full_name} (motorista ${row.driver_id})`
                    : "Esta conta não tem ficha de motorista."}
                </dd>
              </div>
            </dl>

            {row.email && row.phone && (
              <p className="text-muted-foreground text-xs mt-4">
                Contacto secundário: {row.phone}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
