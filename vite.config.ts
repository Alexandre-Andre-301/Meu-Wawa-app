import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // O :8000 desta máquina é do PIGA. Sem isto, o proxy entrega o 404 HTML do
  // PIGA a todos os pedidos do Wawa e a app parece estar partida.
  const apiTarget = env.VITE_API_TARGET || 'http://127.0.0.1:8000'
  const wsTarget = apiTarget.replace(/^http/, 'ws')
  const proxy = {
    '/api': { target: apiTarget, changeOrigin: true },
    '/ws': { target: wsTarget, ws: true },
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: { proxy },
    preview: { proxy },
  }
})
