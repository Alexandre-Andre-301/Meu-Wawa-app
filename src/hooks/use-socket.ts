import { useEffect, useRef } from "react"

export function useSocket(namespace: string) {
  const ref = useRef<any>()

  useEffect(() => {
    const url = `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:8000"}${namespace}`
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
  }, [namespace])

  return {
    socket: ref.current,
    emit: (event: string, data: any) => {
      if (ref.current && ref.current.readyState === WebSocket.OPEN) {
        ref.current.send(JSON.stringify({ event, data }))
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