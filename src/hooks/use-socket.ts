import { useEffect, useMemo, useRef } from "react"

type Listener = (data: unknown) => void

export function useSocket(namespace: string, token?: string) {
  const ref = useRef<WebSocket | null>(null)
  const listeners = useRef(new Map<string, Set<Listener>>())

  useEffect(() => {
    const baseUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:8000"
    const socket = new WebSocket(`${baseUrl}${namespace}`)
    ref.current = socket

    socket.onmessage = (event: MessageEvent) => {
      let payload: { event?: string; data?: unknown }
      try {
        payload = JSON.parse(event.data as string)
      } catch {
        return
      }
      if (!payload?.event) return
      listeners.current
        .get(payload.event)
        ?.forEach((listener) => listener(payload.data))
    }

    socket.onerror = (event: Event) => {
      console.error("WebSocket error:", event)
    }

    return () => {
      socket.close()
      if (ref.current === socket) ref.current = null
    }
  }, [namespace, token])

  return useMemo(
    () => ({
      get socket() {
        return ref.current
      },
      emit: (event: string, data: unknown) => {
        if (ref.current?.readyState === WebSocket.OPEN) {
          ref.current.send(JSON.stringify({ event, data, token }))
        }
      },
      on: (event: string, handler: Listener) => {
        const set = listeners.current.get(event) ?? new Set<Listener>()
        set.add(handler)
        listeners.current.set(event, set)
        return () => {
          listeners.current.get(event)?.delete(handler)
        }
      },
      off: (event: string, handler?: Listener) => {
        const set = listeners.current.get(event)
        if (!set) return
        if (handler) set.delete(handler)
        else set.clear()
      },
    }),
    [token]
  )
}
