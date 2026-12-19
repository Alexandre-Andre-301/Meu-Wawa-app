import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import { useAuthStore } from "@/store/auth"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { useSocket } from "@/hooks/use-socket"
import { useToast } from "@/hooks/use-toast"

// Shape of /api/trips/{active,history} after serialize_trip (T44).
interface TripSummary {
  id: number
  status: string
  started_at: string | null
  ended_at: string | null
  route?: { id: number; name: string; origin: string; destination: string } | null
  vehicle?: { id: number; plate: string; model: string; capacity: number } | null
}

interface ActiveTripResponse {
  active: boolean
  message?: string
  trip?: TripSummary | null
}

interface RouteOption {
  id: number
  name: string
  origin: string
  destination: string
}

interface VehicleOption {
  id: number
  plate: string
  model: string
  capacity: number
  driver_id: number | null
}

const startTripSchema = z.object({
  vehicle_id: z.number().int().positive("Escolhe um veículo"),
  route_id: z.number().int().positive("Escolhe uma rota"),
})

type StartTripFormValues = z.infer<typeof startTripSchema>

export default function DriverPage() {
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { register, handleSubmit } = useForm<StartTripFormValues>({
    resolver: zodResolver(startTripSchema),
    defaultValues: { vehicle_id: 0, route_id: 0 },
  })

  // O backend traduz o token para a ficha de motorista: nenhum destes pedidos
  // leva driver_id (T43).
  const { data: activeTrip, isLoading: activeLoading } = useQuery({
    queryKey: ["trips", "active"],
    queryFn: async () => (await api.get<ActiveTripResponse>("trips/active")).data,
    enabled: !!user?.role?.includes("driver"),
  })

  const { data: history = [], isLoading: historyLoading } = useQuery({
    queryKey: ["trips", "history"],
    queryFn: async () => (await api.get<TripSummary[]>("trips/history")).data,
    enabled: !!user?.role?.includes("driver"),
  })

  const { data: routes = [] } = useQuery({
    queryKey: ["routes"],
    queryFn: async () => (await api.get<RouteOption[]>("routes")).data,
  })

  const { data: vehicles = [] } = useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => (await api.get<VehicleOption[]>("vehicles")).data,
  })

  // O motorista não tem como saber o seu drivers.id, mas as viagens dele
  // entregam os veículos que já usa: esses somam-se aos livres.
  const myVehicleIds = new Set(history.map((trip) => trip.vehicle?.id))
  const startableVehicles = vehicles.filter(
    (vehicle) => vehicle.driver_id === null || myVehicleIds.has(vehicle.id),
  )

  const invalidateTrips = () => {
    queryClient.invalidateQueries({ queryKey: ["trips"] })
    queryClient.invalidateQueries({ queryKey: ["admin:stats"] })
  }

  const { mutate: startTrip, isPending: startPending } = useMutation({
    // vehicle_id e route_id vão na query string até existirem esquemas de
    // pedido (T10); o body JSON seria ignorado pelo FastAPI.
    mutationFn: async ({ vehicle_id, route_id }: StartTripFormValues) =>
      (await api.post<TripSummary>("trips/start", null, {
        params: { vehicle_id, route_id },
      })).data,
    onSuccess: (trip) => {
      invalidateTrips()
      toast({
        title: "Viagem iniciada",
        description: `${trip.route?.name ?? "Rota"} · ${trip.vehicle?.plate ?? "veículo"}`,
      })
    },
    onError: () => {
      toast({
        title: "Não foi possível iniciar",
        description: "Já existe uma viagem ativa ou o veículo está atribuído a outro motorista.",
        variant: "destructive",
      })
    },
  })

  const { mutate: finishTrip, isPending: finishPending } = useMutation({
    mutationFn: async (trip_id: number) =>
      (await api.post<TripSummary>(`trips/${trip_id}/finish`)).data,
    onSuccess: () => {
      invalidateTrips()
      toast({ title: "Viagem terminada", description: "Ficou no teu histórico." })
    },
    onError: () => {
      toast({
        title: "Não foi possível terminar",
        description: "A viagem já não está ativa.",
        variant: "destructive",
      })
    },
  })

  const { socket, emit } = useSocket("/ws")

  useEffect(() => {
    if (!user?.role?.includes("driver")) return
    if (socket) {
      emit("join:driver", user?.id)
    }
  }, [user, socket, emit])

  return (
    <div className="container mx-auto px-4 py-6 pb-24">
      <h2 className="text-2xl font-semibold mb-6">Dashboard de Motorista</h2>

      {/* Active Trip Section */}
      <div className="bg-card p-6 rounded-xl mb-8 shadow-sm">
        <h3 className="text-xl font-semibold mb-4">Viagem Ativa</h3>

        {activeLoading && <p>Carregando...</p>}

        {activeTrip?.active && (
          <p className="text-sm text-yellow-800">
            📍 Viagem em andamento - {activeTrip?.trip?.route?.name || "destino"}
          </p>
        )}

        {!activeTrip?.active && (
          <p className="text-muted-foreground">
            Nenhuma viagem ativa. Clique em "Iniciar Viagem" para começar.
          </p>
        )}

        {activeTrip?.active && (
          <div className="mt-3">
            <Button
              onClick={() => finishTrip(activeTrip.trip!.id)}
              disabled={finishPending}
            >
              {finishPending ? "Finalizando..." : "Terminar Viagem"}
            </Button>
          </div>
        )}

        {!activeTrip?.active && (
          <form
            onSubmit={handleSubmit((data) => startTrip(data))}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Veículo
                  <span className="text-red-500">*</span>
                </label>
                <select
                  {...register("vehicle_id", { valueAsNumber: true })}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  <option value={0}>Selecionar veículo</option>
                  {startableVehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.plate} · {vehicle.model} ({vehicle.capacity})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Rota
                  <span className="text-red-500">*</span>
                </label>
                <select
                  {...register("route_id", { valueAsNumber: true })}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  <option value={0}>Selecionar rota</option>
                  {routes.map((route) => (
                    <option key={route.id} value={route.id}>
                      {route.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Button type="submit" disabled={startPending}>
              {startPending ? "Iniciando..." : "Iniciar Viagem"}
            </Button>
          </form>
        )}

        {/* Trip History Section */}
        <div className="mt-8 pt-8 border-t">
          <h3 className="text-xl font-semibold mb-4">Histórico de Viagens</h3>

          {historyLoading && <p>Carregando histórico...</p>}

          {!historyLoading && history.length === 0 && (
            <p className="text-muted-foreground">Nenhuma viagem encontrada.</p>
          )}

          {!historyLoading && history.length > 0 && (
            <div className="space-y-4">
              {history.map((trip) => (
                <div key={trip.id} className="p-4 rounded-xl border gray-200 hover:bg-gray-50">
                  <p className="font-medium">
                    Saída: {trip.started_at ? new Date(trip.started_at).toLocaleDateString() : "N/A"}
                    {trip.ended_at ? ` - Chegada: ${new Date(trip.ended_at).toLocaleDateString()}` : " (em andamento)"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {trip.route?.name || "Sem rota"} | {trip.vehicle?.plate || "Sem veículo"}
                  </p>
                  <span
                    className={
                      trip.status === "completed"
                        ? "bg-green-100 text-green-800 inline-block px-2 py-1 rounded"
                        : trip.status === "cancelled"
                          ? "bg-red-100 text-red-800 inline-block px-2 py-1 rounded"
                          : "bg-yellow-100 text-yellow-800 inline-block px-2 py-1 rounded"
                    }
                  >
                    {trip.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {historyLoading && <p>Carregando histórico...</p>}
        </div>
      </div>
    </div>
  )
}
