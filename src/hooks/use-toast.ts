import { useState } from "react"

export function useToast() {
  const [active, setActive] = useState(false)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [variant, setVariant] = useState("default")

  const toast = (props: {
    title: string
    description: string
    variant?: "default" | "destructive"
    duration?: number
  }) => {
    setTitle(props.title)
    setDescription(props.description)
    setVariant(props.variant ?? "default")
    setActive(true)
    setTimeout(() => setActive(false), props.duration ?? 5000)
  }

  return { toast, active, title, description, variant }
}