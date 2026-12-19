import { dismissToast, useToastQueue } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

export function Toaster() {
  const queue = useToastQueue()

  if (queue.length === 0) return null

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
      {queue.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            "pointer-events-auto rounded-xl border p-4 shadow-lg",
            item.variant === "destructive"
              ? "border-destructive/50 bg-card text-card-foreground"
              : "border-border bg-card text-card-foreground",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p
                className={cn(
                  "text-sm font-semibold",
                  item.variant === "destructive" && "text-destructive",
                )}
              >
                {item.title}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              className="text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Fechar aviso"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
