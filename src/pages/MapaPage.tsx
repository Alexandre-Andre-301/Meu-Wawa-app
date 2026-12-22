import { useEffect, useRef } from "react"
import { Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import L from "leaflet"
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet"
import "leaflet/dist/leaflet.css"
import { listTripPositions, type TripPosition } from "@/services/trips"
import { useAuthStore } from "@/store/auth"

const LUANDA: [number, number] = [-8.8383, 13.2344]

const pino = L.divIcon({
  className: "wawa-pin-box",
  html: '<span class="wawa-pin">W</span>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  popupAnchor: [0, -16],
})

function EnquadraNasRotas({ positions }: { positions: TripPosition[] }) {
  const map = useMap()
  const jaEnquadrado = useRef(false)

  useEffect(() => {
    if (jaEnquadrado.current || positions.length === 0) return
    const bounds = L.latLngBounds(
      positions.flatMap((position) => position.path.map(([lat, lng]) => L.latLng(lat, lng))),
    )
    map.fitBounds(bounds, { padding: [28, 28] })
    jaEnquadrado.current = true
  }, [positions, map])

  return null
}

export default function MapaPage() {
  const user = useAuthStore((state) => state.user)

  const { data, isLoading, isError } = useQuery({
    queryKey: ["trip-positions"],
    queryFn: listTripPositions,
    refetchInterval: 5000,
    enabled: !!user,
  })

  const positions = data?.positions ?? []

  if (!user) {
    return (
      <div className="wawa-card p-5">
        <h1 className="wawa-title text-2xl">Mapa</h1>
        <p className="mt-2 text-sm">
          Precisas de conta para ver os wawas.{" "}
          <Link to="/login" className="font-bold text-wawa-red">
            Entrar
          </Link>{" "}
          ou{" "}
          <Link to="/register" className="font-bold text-wawa-red">
            criar conta de passageiro
          </Link>
          .
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <section>
        <h1 className="wawa-title text-2xl">Wawas em movimento</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isLoading
            ? "A carregar o mapa…"
            : `${positions.length} wawa${positions.length === 1 ? "" : "s"} em viagem agora.`}
        </p>
      </section>

      <div className="wawa-card overflow-hidden">
        <div className="wawa-band wawa-band-red">
          <span>Mapa</span>
          <span className="ml-auto text-xs font-black">SIMULADO</span>
        </div>

        {isError ? (
          <p className="p-5 text-sm text-destructive">
            Não consegui ler as posições. Entra outra vez e tenta de novo.
          </p>
        ) : positions.length === 0 && !isLoading ? (
          <p className="p-5 text-sm text-muted-foreground">
            Nenhum wawa em viagem neste momento.
          </p>
        ) : (
          <MapContainer
            className="wawa-map h-[58vh] w-full"
            center={LUANDA}
            zoom={12}
            scrollWheelZoom={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <EnquadraNasRotas positions={positions} />
            {positions.map((position) => (
              <Polyline
                key={`trajeto-${position.trip_id}`}
                positions={position.path}
                pathOptions={{ color: "#1a1c1c", weight: 3, opacity: 0.55 }}
              />
            ))}
            {positions.map((position) => (
              <Marker
                key={`wawa-${position.trip_id}`}
                position={[position.latitude, position.longitude]}
                icon={pino}
              >
                <Popup>
                  <p className="font-black">{position.trip.route?.name ?? "Rota sem nome"}</p>
                  <p className="text-sm">
                    {position.trip.vehicle?.plate ?? "sem matrícula"} ·{" "}
                    {position.trip.vehicle?.model ?? "—"}
                  </p>
                  <p className="text-sm">
                    a caminho de {position.next_stop} · {Math.round(position.progress * 100)}%
                  </p>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>

      {data && (
        <p className="text-xs text-muted-foreground">
          {data.method}. Actualiza a cada 5 segundos. Os nomes das paragens vêm do levantamento de
          demonstração e aguardam confirmação de campo.
        </p>
      )}
    </div>
  )
}
