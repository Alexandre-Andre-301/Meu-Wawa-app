import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { MapPinned, UserCircle2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/auth'

function HomePage() {
  return (
    <div className="container mx-auto flex flex-col items-center gap-6 px-4 py-16 text-center">
      <MapPinned className="size-16 text-primary" />
      <h1 className="text-4xl font-bold">Meu Wawa</h1>
      <p className="max-w-xl text-muted-foreground">
        Encontre os Wawas e as rotas disponíveis em Luanda. A ponte entre
        passageiros e motoristas.
      </p>
      <Button asChild>
        <Link to="/routes">Ver rotas disponíveis</Link>
      </Button>
    </div>
  )
}

function RoutesPage() {
  return (
    <div className="container mx-auto px-4 py-10">
      <h2 className="mb-4 text-2xl font-semibold">Rotas</h2>
      <p className="text-muted-foreground">
        As rotas serão listadas aqui (Fase de rotas).
      </p>
    </div>
  )
}

function LoginPage() {
  const user = useAuthStore((s) => s.user)
  return (
    <div className="container mx-auto max-w-sm px-4 py-12">
      <h2 className="mb-4 text-2xl font-semibold">Entrar</h2>
      {user && <Navigate to={user.role === 'admin' ? '/admin' : '/driver'} replace />}
      <p className="text-muted-foreground">Formulário de login (Fase de autenticação).</p>
    </div>
  )
}

function RegisterPage() {
  return (
    <div className="container mx-auto max-w-sm px-4 py-12">
      <h2 className="mb-4 text-2xl font-semibold">Registar motorista</h2>
      <p className="text-muted-foreground">Formulário de registo (Fase de autenticação).</p>
    </div>
  )
}

function DriverPage() {
  return (
    <div className="container mx-auto px-4 py-10">
      <h2 className="text-2xl font-semibold">Dashboard de motorista</h2>
      <p className="mt-2 text-muted-foreground">Em construção.</p>
    </div>
  )
}

function AdminPage() {
  return (
    <div className="container mx-auto px-4 py-10">
      <h2 className="text-2xl font-semibold">Dashboard de administrador</h2>
      <p className="mt-2 text-muted-foreground">Em construção.</p>
    </div>
  )
}

function NotFound() {
  return (
    <div className="container mx-auto px-4 py-20 text-center">
      <h2 className="text-3xl font-bold">404</h2>
      <p className="mt-2 text-muted-foreground">Página não encontrada.</p>
    </div>
  )
}

function Layout() {
  const { user, logout } = useAuthStore()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <NavLink to="/" className="flex items-center gap-2 font-bold">
            <MapPinned className="size-6 text-primary" />
            Meu Wawa
          </NavLink>
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <NavLink to="/routes">Rotas</NavLink>
            </Button>
            {user ? (
              <>
                {user.role === 'driver' && (
                  <Button asChild variant="ghost" size="sm">
                    <NavLink to="/driver">Motorista</NavLink>
                  </Button>
                )}
                {user.role === 'admin' && (
                  <Button asChild variant="ghost" size="sm">
                    <NavLink to="/admin">Admin</NavLink>
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={logout}>
                  Sair
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <NavLink to="/login">Entrar</NavLink>
                </Button>
                <Button asChild size="sm">
                  <NavLink to="/register">
                    <UserCircle2 /> Registar
                  </NavLink>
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
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/driver" element={<DriverPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return <Layout />
}
