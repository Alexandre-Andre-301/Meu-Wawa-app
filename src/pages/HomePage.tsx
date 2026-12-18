import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuthStore } from "@/store/auth"
import { listFavoriteRoutes } from "@/services/favorites"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"

export default function HomePage() {
  const navigate = useNavigate()
  const { user, favoriteRoutes, toggleFavorite } = useAuthStore()
  const { toast } = useToast()

  useEffect(() => {
    ;(async () => {
      if (user?.role === "passenger") {
        try {
          const { data } = await listFavoriteRoutes()
          // Note: store would need setFavoriteRoutes action, kept simple for now
          console.log("Seus favoritos:", data.favorites)
        } catch (e) {
          // ok
        }
      }
    })()
  }, [user])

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

      {/* Passenger section - favorite routes */}
      {user?.role === "passenger" && (
        <div className="mb-6">
          <h2 className="text-xl font-medium mb-3">Suas rotas favoritas</h2>
          <p className="text-sm text-muted-foreground">
            Gerencie suas rotas favoritas para acesso rápido
          </p>
          <Button
            onClick={() => toggleFavorite(0, searchOrigin || "Rota")}
            disabled={!searchOrigin || !searchDestination}
            variant="outline"
          >
            Adicionar rota aos favoritos
          </Button>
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