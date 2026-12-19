import { NavLink, Navigate, Routes, Route } from "react-router-dom"
import { Bus, LayoutDashboard, LogOut, Map as MapIcon, MapPinned, Route as RouteIcon, Home } from "lucide-react"

import { useAuthStore } from "@/store/auth"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import HomePage from "../pages/HomePage.tsx"
import RoutesPage from "../pages/RoutesPage.tsx"
import MapPage from "../pages/MapaPage.tsx"
import LoginPage from "../pages/LoginPage.tsx"
import RegisterPage from "../pages/RegisterPage.tsx"
import AdminDashboard from "../pages/AdminDashboard.tsx"
import AdminUserDetail from "../pages/AdminUserDetail.tsx"
import DriverPage from "../pages/DriverPage.tsx"
import { Toaster } from "@/components/ui/toaster"

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore()

  if (user) {
    if (user.role === "admin") return <Navigate to="/admin" replace />
    if (user.role === "driver") return <Navigate to="/driver" replace />
    return <Navigate to="/" replace />
  }

  return children
}

function AuthenticatedRoute({
  children,
  role,
}: {
  children: React.ReactNode
  role?: "passenger" | "driver" | "admin"
}) {
  const { user, canAccess } = useAuthStore()

  if (role && !canAccess(role)) {
    if (user?.role === "admin" && !canAccess("driver")) {
      return <Navigate to="/admin" replace />
    }
    if (user?.role === "driver" && !canAccess("admin")) {
      return <Navigate to="/driver" replace />
    }
    return <Navigate to="/login" replace />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return children
}

export function AppShell() {
  const { user, logout: logoutStore } = useAuthStore()
  const { toast } = useToast()

  const handleLogout = () => {
    logoutStore()
    localStorage.removeItem("meu_wawa_token")
    localStorage.removeItem("meu_wawa_user")
    toast({
      title: "Logout",
      description: "Sessão encerrada com sucesso",
    })
  }

  // A demo é um telemóvel: as três páginas que existem de verdade, sempre à mão
  // em baixo. Nada entra aqui sem <Route> — foi assim que T25 nasceu.
  const tabs = [
    user?.role === "driver"
      ? { to: "/driver", label: "Viagem", Icon: Bus }
      : user?.role === "admin"
        ? { to: "/admin", label: "Painel", Icon: LayoutDashboard }
        : { to: "/", label: "Início", Icon: Home },
    { to: "/routes", label: "Rotas", Icon: RouteIcon },
    { to: "/mapa", label: "Mapa", Icon: MapIcon },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-wawa-paper">
      <header className="sticky top-0 z-40 border-b-2 border-wawa-ink bg-wawa-yellow">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <NavLink to="/" className="flex items-baseline gap-2">
            <MapPinned className="size-5 text-wawa-ink" />
            <span className="text-xl font-black italic tracking-tighter text-wawa-ink">
              WAWA
            </span>
            <span className="text-[10px] font-bold tracking-[0.25em] text-wawa-ink">
              LUANDA
            </span>
          </NavLink>
          {user ? (
            <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Sair">
              <LogOut className="size-4" />
              Sair
            </Button>
          ) : (
            <Button asChild size="sm">
              <NavLink to="/login">Entrar</NavLink>
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-28 pt-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/mapa" element={<MapPage />} />
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route
            path="/driver"
            element={
              <AuthenticatedRoute role="driver">
                <DriverPage />
              </AuthenticatedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AuthenticatedRoute role="admin">
                <AdminDashboard />
              </AuthenticatedRoute>
            }
          />
          <Route
            path="/admin/user/:userId"
            element={
              <AuthenticatedRoute role="admin">
                <AdminUserDetail />
              </AuthenticatedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <nav className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t-2 border-wawa-ink bg-card">
        <div className="grid grid-cols-3">
          {tabs.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-1 py-3 text-[11px] font-bold uppercase tracking-wide",
                  isActive
                    ? "bg-wawa-yellow text-wawa-ink"
                    : "text-muted-foreground hover:bg-muted",
                )
              }
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          ))}
        </div>
        {!user && (
          <NavLink
            to="/register"
            className="block border-t-2 border-wawa-ink bg-wawa-red py-3 text-center text-[11px] font-bold uppercase tracking-wide text-white"
          >
            Registar motorista
          </NavLink>
        )}
      </nav>

      <Toaster />
    </div>
  )
}