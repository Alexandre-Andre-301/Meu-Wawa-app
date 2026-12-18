import { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useAuthStore } from "@/store/auth"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { useQuery, useMutation } from "@tanstack/react-query"
import { useSocket } from "@/hooks/use-socket"

export default function DriverPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { toast } = useToast()

  // Formulário: iniciar viagem com validação Zod
  const startTripSchema = z.object({
    vehicle_id: z.number().int().positive("ID do veículo inválido"),
    route_id: z.number().int().positive("ID da rota inválida"),
  })

  type StartTripFormValues = z.infer<typeof startTripSchema>

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<StartTripFormValues>({
    resolver: zodResolver(startTripSchema),
  })

  // Query: active trip
  const { data: activeTrip, isLoading: activeLoading } = useQuery({
    queryKey: ["trips", "active", user?.id],
    queryFn: async () => {
      const res = await api.get("/api/trips/active", {
        params: { driver_id: user?.id },
      })
      return res.data
    },
    enabled: !!user?.role?.includes("driver"),
  })

  // Query: trip history
  const { data: history, isLoading: historyLoading } = useQuery({
    queryKey: ["trips", "history", user?.id],
    queryFn: async () => {
      const res = await api.get("/api/trips/history", {
        params: { driver_id: user?.id },
      })
      return res.data
    },
    enabled: !!user?.role?.includes("driver"),
  })

// Mutation: start trip
const { mutate: startTrip, isPending: startPending } = useMutation({
    mutationFn: async ({ vehicle_id, route_id }) => {
      const res = await api.post("/api/trips/start", {
        driver_id: user?.id,
        vehicle_id,
        route_id,
      })
      return res.data
    },
  })

  // Mutation: finish trip
  const { mutate: finishTrip, isPending: finishPending } = useMutation({
    mutationFn: async (trip_id: number) => {
      const res = await api.post(`/api/trips/${trip_id}/finish`)
      return res.data
    },
  })

  // Socket for real-time location
  const { socket, emit, on } = useSocket("/ws")
  const [driverLocation, setDriverLocation] = useState({
    latitude: 0,
    longitude: 0,
    timestamp: "",
  })

  useEffect(() => {
    if (!user?.role?.includes("driver")) return

    on("location:update", (data: any) => {
      setDriverLocation({
        latitude: data.latitude,
        longitude: data.longitude,
        timestamp: data.timestamp,
      })
    })

    if (socket) {
      emit("join:driver", user?.id)
    }

    return () => {
      off("location:update")
    }
  }, [user, socket])

  return (
    <div className="container mx-auto px-4 py-10">
      <h2 className="text-2xl font-semibold mb-6">
        Dashboard de Motorista
      </h2>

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
              onClick={() => finishTrip(activeTrip.trip.id)}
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
            disabled={startPending}
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Veículo
                  <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  name="vehicle_id"
                  placeholder="ID do veículo"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Rota
                  <span className="text-red-500">*</span>
                </label>
                <Input
                  type="number"
                  name="route_id"
                  placeholder="ID da rota"
                  required
                />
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