import { useSyncExternalStore } from "react"

export interface ToastInput {
  title: string
  description: string
  variant?: "default" | "destructive"
  duration?: number
}

export interface ToastItem {
  id: number
  title: string
  description: string
  variant: "default" | "destructive"
}

let seq = 0
let queue: ToastItem[] = []
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) listener()
}

export function dismissToast(id: number) {
  queue = queue.filter((t) => t.id !== id)
  notify()
}

export function toast(props: ToastInput) {
  const item: ToastItem = {
    id: ++seq,
    title: props.title,
    description: props.description,
    variant: props.variant ?? "default",
  }
  queue = [...queue, item]
  notify()
  setTimeout(() => dismissToast(item.id), props.duration ?? 5000)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useToastQueue(): ToastItem[] {
  return useSyncExternalStore(subscribe, () => queue)
}

export function useToast() {
  return { toast }
}
