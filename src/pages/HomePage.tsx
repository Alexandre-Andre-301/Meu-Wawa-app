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
    <div className="container mx-auto flex flex-col items-center gap-6 px-4 py-16 text-center">
      <h1 className="text-4xl font-bold">Meu Wawa</h1>
      <p className="max-w-xl text-muted-foreground">
        Plataforma para modernizar o transporte coletivo informal de Luanda
      </p>

      {/* Secção do passageiro — rotas favoritas */}
      {user?.role === "passenger" && (
        <div className="mb-6 w-full max-w-md text-left">
          <h2 className="text-xl font-medium mb-3">As tuas rotas favoritas</h2>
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
          <ul className="space-y-2">
            {favoriteRoutes.map((route) => (
              <li
                key={route.route_id}
                className="rounded-xl border border-border bg-card p-3"
              >
                <p className="font-medium">{route.name}</p>
                <p className="text-sm text-muted-foreground">
                  {route.origin} → {route.destination}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Search section */}
      <div className="mb-6">
        <h2 className="text-xl font-medium mb-3">Procurar Wawa</h2>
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
        <Button onClick={handleSearch}>Buscar</Button>
      </div>
    </div>
  )
}