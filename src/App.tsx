import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import "./index.css"
import { AppShell } from "./pages/AppShell"

// Auto-login: tenta ler token do localStorage e fazer /me
;(async () => {
  const storedToken = localStorage.getItem("meu_wawa_token")
  if (storedToken) {
    try {
      const me = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${storedToken}` },
      }).then((r) => r.json())
      // Store in Zustand - need to import useAuthStore after component mounts
      // We'll do this in the componentDidMount equivalent
      ;(window as any).storedAuth = { token: storedToken, user: me }
    } catch (e) {
      localStorage.removeItem("meu_wawa_token")
      localStorage.removeItem("meu_wawa_user")
    }
  }
})()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)