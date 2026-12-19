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
    <div className="flex flex-col gap-6">
      <h2 className="wawa-title text-3xl">Viagem</h2>

      {/* Viagem ativa */}
      <section className="wawa-card">
        <div className={`wawa-band ${activeTrip?.active ? "wawa-band-red" : ""}`}>
          <span>Viagem ativa</span>
          {activeTrip?.active && <span>no ar</span>}
        </div>
        <div className="space-y-4 p-5">
          {activeLoading && <p className="text-sm text-muted-foreground">A carregar…</p>}

          {activeTrip?.active && (
            <>
              <p className="wawa-title text-xl">{activeTrip.trip?.route?.name ?? "Rota"}</p>
              <p className="text-sm text-muted-foreground">
                {activeTrip.trip?.vehicle?.plate ?? "Sem veículo"} ·{" "}
                {activeTrip.trip?.started_at
                  ? new Date(activeTrip.trip.started_at).toLocaleTimeString("pt-PT", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—"}{" "}
                de saída
              </p>
              <Button
                variant="destructive"
                onClick={() => finishTrip(activeTrip.trip!.id)}
                disabled={finishPending}
              >
                {finishPending ? "A terminar…" : "Terminar viagem"}
              </Button>
            </>
          )}

          {!activeLoading && !activeTrip?.active && (
            <form onSubmit={handleSubmit((data) => startTrip(data))} className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Nenhuma viagem ativa. Escolhe o veículo e a rota para começar.
              </p>
              <div>
                <label className="mb-1 block text-sm font-bold">Veículo</label>
                <select className="wawa-select" {...register("vehicle_id", { valueAsNumber: true })}>
                  <option value={0}>Selecionar veículo</option>
                  {startableVehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.plate} · {vehicle.model} ({vehicle.capacity} lugares)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold">Rota</label>
                <select className="wawa-select" {...register("route_id", { valueAsNumber: true })}>
                  <option value={0}>Selecionar rota</option>
                  {routes.map((route) => (
                    <option key={route.id} value={route.id}>
                      {route.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button type="submit" className="w-full" disabled={startPending}>
                {startPending ? "A iniciar…" : "Iniciar viagem"}
              </Button>
            </form>
          )}
        </div>
      </section>

      {/* Histórico */}
      <section className="wawa-card">
        <div className="wawa-band">
          <span>Histórico de viagens</span>
          {!historyLoading && <span>{history.length}</span>}
        </div>
        <div className="space-y-4 p-5">
          {historyLoading && <p className="text-sm text-muted-foreground">A carregar…</p>}

          {!historyLoading && history.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma viagem encontrada.</p>
          )}

          {!historyLoading &&
            history.map((trip) => (
              <article key={trip.id} className="border-2 border-wawa-ink bg-wawa-paper p-4">
                <p className="font-bold">{trip.route?.name ?? "Sem rota"}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {trip.vehicle?.plate ?? "Sem veículo"} ·{" "}
                  {trip.started_at ? new Date(trip.started_at).toLocaleDateString("pt-PT") : "—"}
                  {trip.ended_at
                    ? ` → ${new Date(trip.ended_at).toLocaleDateString("pt-PT")}`
                    : " → em andamento"}
                </p>
                <span
                  className={
                    trip.status === "completed"
                      ? "mt-2 inline-block bg-green-100 px-2 py-1 text-xs font-bold uppercase text-green-800"
                      : trip.status === "cancelled"
                        ? "mt-2 inline-block bg-wawa-red px-2 py-1 text-xs font-bold uppercase text-white"
                        : "mt-2 inline-block bg-wawa-yellow px-2 py-1 text-xs font-bold uppercase text-wawa-ink"
                  }
                >
                  {trip.status}
                </span>
              </article>
            ))}
        </div>
      </section>
    </div>
  )
}
