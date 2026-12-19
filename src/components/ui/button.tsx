import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const press =
  "hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_var(--wawa-ink)] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"

const buttonVariants = cva(
  `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none text-sm font-bold uppercase tracking-wide transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive cursor-pointer`,
  {
    variants: {
      variant: {
        default: `border-2 border-wawa-ink bg-wawa-yellow text-wawa-ink shadow-[4px_4px_0_0_var(--wawa-ink)] ${press}`,
        destructive: `border-2 border-wawa-ink bg-wawa-red text-white shadow-[4px_4px_0_0_var(--wawa-ink)] ${press}`,
        outline: `border-2 border-wawa-ink bg-card text-wawa-ink shadow-[4px_4px_0_0_var(--wawa-ink)] ${press}`,
        secondary: `border-2 border-wawa-ink bg-card text-wawa-ink shadow-[4px_4px_0_0_var(--wawa-ink)] ${press}`,
        ghost:
          "border-2 border-transparent text-foreground hover:bg-muted hover:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 py-2 has-[>svg]:px-4",
        sm: "h-9 gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-12 px-7 has-[>svg]:px-5",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
