import { useEffect, useRef } from "react"

export function useSocket(namespace: string, token?: string) {
  const ref = useRef<any>()

  useEffect(() => {
    // Use Vite's import.meta.env for public URL, fallback to default
    const baseUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:8000"
    const url = `${baseUrl}${namespace}`
    ref.current = new WebSocket(url)

    ref.current.onopen = () => {
      console.log("WebSocket connected")
    }

    ref.current.onmessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data)
      // Trigger a custom event that listeners can subscribe to
      const customEvent = new CustomEvent("socket:message", {
        detail: data,
      })
      window.dispatchEvent(customEvent)
    }

    ref.current.onerror = (error) => {
      console.error("WebSocket error:", error)
    }

    ref.current.onclose = () => {
      console.log("WebSocket closed")
    }

    return () => {
      ref.current?.close()
    }
  }, [namespace, token])

  return {
    socket: ref.current,
    emit: (event: string, data: any) => {
      if (ref.current && ref.current.readyState === WebSocket.OPEN) {
        // Include token in the message for backend authentication
        const tokenToUse = token || localStorage.getItem("meu_wawa_token")
        ref.current.send(JSON.stringify({ event, data, token: tokenToUse }))
      }
    },
    on: (event: string, handler: (data: any) => void) => {
      const handlerFunc = (e: MessageEvent) => {
        const data = JSON.parse(e.data)
        if (data.event === event) {
          handler(data.data)
        }
      }
      window.addEventListener("socket:message", handlerFunc)
      return () => {
        window.removeEventListener("socket:message", handlerFunc)
      }
    },
    off: (event: string, handler?: (data: any) => void) => {
      if (handler) {
        const handlerFunc = (e: MessageEvent) => {
          const data = JSON.parse(e.data)
          if (data.event === event) {
            handler(data.data)
          }
        }
        window.removeEventListener("socket:message", handlerFunc)
      } else {
        window.removeEventListener("socket:message", window.event as EventListener)
      }
    },
  }
}