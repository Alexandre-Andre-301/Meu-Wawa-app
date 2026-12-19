import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuthStore } from "@/store/auth"
import { listFavoriteRoutes } from "@/services/favorites"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function HomePage() {
  const navigate = useNavigate()
  const { user, favoriteRoutes, setFavoriteRoutes } = useAuthStore()
  const [favoritesError, setFavoritesError] = useState(false)

  useEffect(() => {
    if (user?.role !== "passenger") return
    ;(async () => {
      try {
        const response = await listFavoriteRoutes()
        setFavoriteRoutes(response.favorites)
        setFavoritesError(false)
      } catch {
        setFavoritesError(true)
      }
    })()
  }, [user, setFavoriteRoutes])

  const [searchOrigin, setSearchOrigin] = useState("")
  const [searchDestination, setSearchDestination] = useState("")

  const handleSearch = () => {
    if (searchOrigin && searchDestination) {
      navigate(`/routes?origin=${searchOrigin}&destination=${searchDestination}`)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h1 className="wawa-title text-3xl">Onde queres ir?</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Plataforma para modernizar o transporte colectivo informal de Luanda.
        </p>
      </section>

      {/* Search section */}
      <section className="wawa-card">
        <div className="wawa-band">
          <span>Procurar wawa</span>
        </div>
        <div className="space-y-3 p-5">
          <div className="flex gap-2">
            <Input
              placeholder="De"
              value={searchOrigin}
              onChange={(e) => setSearchOrigin(e.target.value)}
            />
            <Input
              placeholder="Para"
              value={searchDestination}
              onChange={(e) => setSearchDestination(e.target.value)}
            />
          </div>
          <Button className="w-full" onClick={handleSearch}>
            Buscar
          </Button>
          {!searchOrigin || !searchDestination ? (
            <p className="text-xs text-muted-foreground">
              Preenche os dois campos para procurar.
            </p>
          ) : null}
        </div>
      </section>

      {/* Secção do passageiro — rotas favoritas */}
      {user?.role === "passenger" && (
        <section className="wawa-card">
          <div className="wawa-band">
            <span>As tuas rotas favoritas</span>
          </div>
          <div className="p-5">
            {favoritesError && (
              <p className="text-sm text-destructive">
                Não foi possível ler os favoritos. Entra novamente para tentar outra vez.
              </p>
            )}
            {!favoritesError && favoriteRoutes.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Ainda não guardaste nenhuma rota.
              </p>
            )}
            <ul className="space-y-3">
              {favoriteRoutes.map((route) => (
                <li
                  key={route.route_id}
                  className="border-2 border-wawa-ink bg-wawa-paper p-3"
                >
                  <p className="font-bold">{route.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {route.origin} → {route.destination}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  )
}