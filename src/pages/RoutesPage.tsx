import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Bookmark, Clock, MapPin } from "lucide-react"

import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuthStore } from "@/store/auth"
import { addFavoriteRoute, removeFavoriteRoute } from "@/services/favorites"
import { useToast } from "@/hooks/use-toast"

interface RouteCard {
  id: number
  name: string
  origin: string
  destination: string
  description: string | null
  status: string
}

interface RouteStop {
  id: number
  name: string
  latitude: number
  longitude: number
  order: number
}

const normalise = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

export default function RoutesPage() {
  const [params, setParams] = useSearchParams()
  const [openId, setOpenId] = useState<number | null>(null)
  const [savingId, setSavingId] = useState<number | null>(null)
  const { user, favoriteRoutes, setFavoriteRoutes } = useAuthStore()
  const { toast } = useToast()

  const savedIds = new Set(favoriteRoutes.map((favorite) => favorite.route_id))

  const origin = params.get("origin") ?? ""
  const destination = params.get("destination") ?? ""

  const { data: allRoutes = [], isLoading } = useQuery({
    queryKey: ["routes"],
    queryFn: async () => (await api.get<RouteCard[]>("routes")).data,
  })

  // `GET /routes` não aceita filtros no backend (só /vehicles aceita), por isso a
  // pesquisa é feita aqui por cima da lista — um input que não filtra nada é pior
  // do que nenhum input.
  const routes = allRoutes.filter((route) => {
    const haystack = normalise(`${route.name} ${route.origin} ${route.destination}`)
    return (
      (!origin || haystack.includes(normalise(origin))) &&
      (!destination || haystack.includes(normalise(destination)))
    )
  })

  const { data: detail } = useQuery({
    queryKey: ["routes", openId],
    queryFn: async () =>
      (await api.get<{ route: RouteCard; stops: RouteStop[] }>(`routes/${openId}`)).data,
    enabled: openId !== null,
  })

  const hasFilter = !!origin || !!destination

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  async function toggleFavorite(route: RouteCard) {
    const isSaved = savedIds.has(route.id)
    setSavingId(route.id)
    try {
      if (isSaved) {
        await removeFavoriteRoute(route.id)
        setFavoriteRoutes(favoriteRoutes.filter((favorite) => favorite.route_id !== route.id))
      } else {
        await addFavoriteRoute(route.id)
        setFavoriteRoutes([
          ...favoriteRoutes,
          {
            id: route.id,
            route_id: route.id,
            name: route.name,
            origin: route.origin,
            destination: route.destination,
          },
        ])
      }
      toast({
        title: isSaved ? "Removida dos favoritos" : "Guardada nos favoritos",
        description: route.name,
      })
    } catch {
      toast({
        title: "Não foi possível guardar",
        description: isSaved
          ? "A rota continua nos teus favoritos."
          : "Os favoritos precisam de conta de passageiro.",
        variant: "destructive",
      })
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div>
      <h2 className="wawa-title mb-1 text-3xl">Rotas disponíveis</h2>
      <p className="mb-5 text-sm text-muted-foreground">
        {isLoading
          ? "A carregar rotas…"
          : `${routes.length} ${routes.length === 1 ? "rota" : "rotas"} em Luanda`}
      </p>

      <div className="mb-6 flex gap-2">
        <Input placeholder="Origem" value={origin} onChange={(e) => setParam("origin", e.target.value)} />
        <Input
          placeholder="Destino"
          value={destination}
          onChange={(e) => setParam("destination", e.target.value)}
        />
      </div>

      {!user && (
        <p className="mb-6 text-sm text-muted-foreground">
          Sem conta procuras à vontade;{" "}
          <Link to="/register" className="font-bold text-wawa-red">
            cria uma de passageiro
          </Link>{" "}
          para guardares as rotas que usas todos os dias.
        </p>
      )}

      {!isLoading && routes.length === 0 && (
        <div className="wawa-card p-5">
          <p className="text-sm">
            {hasFilter
              ? `Nenhuma rota de "${origin}" para "${destination}".`
              : "Ainda não há rotas na base — corre a semente de demonstração."}
          </p>
          {hasFilter && (
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setParams({})}>
              Limpar pesquisa
            </Button>
          )}
        </div>
      )}

      <div className="space-y-5">
        {routes.map((route) => (
          <article key={route.id} className="wawa-card">
            <div className="wawa-band">
              <span className="truncate">R{route.id}</span>
              <span className="text-[11px]">{route.status}</span>
            </div>
            <div className="p-5">
              <h3 className="wawa-title mb-2 text-xl">{route.name}</h3>
              <div className="mb-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-4" /> {route.origin} → {route.destination}
                </span>
              </div>
              {route.description && (
                <p className="mb-4 text-sm text-muted-foreground">{route.description}</p>
              )}
              <div className="flex flex-wrap gap-3">
                <Button
                  variant={openId === route.id ? "outline" : "destructive"}
                  size="sm"
                  onClick={() => setOpenId(openId === route.id ? null : route.id)}
                >
                  {openId === route.id ? "Ocultar paragens" : "Ver paragens"}
                </Button>
                {user && (
                  <Button
                    variant={savedIds.has(route.id) ? "secondary" : "outline"}
                    size="sm"
                    disabled={savingId === route.id}
                    onClick={() => void toggleFavorite(route)}
                  >
                    <Bookmark className="size-4" />
                    {savedIds.has(route.id) ? "Guardada" : "Guardar"}
                  </Button>
                )}
              </div>

              {openId === route.id && (
                <div className="mt-4 border-t-2 border-wawa-ink pt-4">
                  {!detail && <p className="text-sm text-muted-foreground">A carregar paragens…</p>}
                  {detail && detail.stops.length === 0 && (
                    <p className="text-sm text-muted-foreground">Esta rota não tem paragens.</p>
                  )}
                  <ol className="space-y-2">
                    {detail?.stops.map((stop) => (
                      <li key={stop.id} className="flex items-center gap-3 text-sm">
                        <span className="flex size-6 shrink-0 items-center justify-center border-2 border-wawa-ink bg-wawa-yellow text-xs font-bold">
                          {stop.order}
                        </span>
                        <span className="font-medium">{stop.name}</span>
                        <Clock className="ml-auto size-3.5 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {stop.latitude.toFixed(4)}, {stop.longitude.toFixed(4)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
