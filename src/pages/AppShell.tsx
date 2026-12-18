import { Link, NavLink, Navigate, Routes, Route, useLocation } from "react-router-dom"
import { MapPinned, UserCircle2 } from "lucide-react"

import { useAuthStore } from "@/store/auth"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import HomePage from "../pages/HomePage.tsx"
import RoutesPage from "../pages/RoutesPage.tsx"
import MapPage from "../pages/MapaPage.tsx"
import LoginPage from "../pages/LoginPage.tsx"
import RegisterPage from "../pages/RegisterPage.tsx"
import AdminDashboard from "../pages/AdminDashboard.tsx"
import DriverPage from "../pages/DriverPage.tsx"
import AdminPage from "../pages/AdminPage.tsx"

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore()
  const location = useLocation()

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
  const { user, canAccess, logout } = useAuthStore()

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

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <NavLink to="/" className="flex items-center gap-2 font-bold">
            <MapPinned className="size-6 text-primary" />
            Meu Wawa
          </NavLink>
          <nav className="flex items-center gap-2">
            <Button asChild>
              <NavLink to="/routes">Rotas</NavLink>
            </Button>
            {user ? (
              <>
                {user.role === "driver" && (
                  <Button asChild variant="ghost" size="sm">
                    <NavLink to="/driver">Motorista</NavLink>
                  </Button>
                )}
                {user.role === "admin" && (
                  <Button asChild variant="ghost" size="sm">
                    <NavLink to="/admin">Admin</NavLink>
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  Sair
                </Button>
                {user.role === "admin" && (
                  <>
                    <Button asChild variant="ghost" size="sm">
                      <NavLink to="/admin/user/create-passenger">Criar Passageiro</NavLink>
                    </Button>
                    <Button asChild variant="ghost" size="sm">
                      <NavLink to="/admin/user/create-driver">Criar Motorista</NavLink>
                    </Button>
                  </>
                )}
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <NavLink to="/login">Entrar</NavLink>
                </Button>
                <Button asChild size="sm">
                  <NavLink to="/register">Registar motorista</NavLink>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}