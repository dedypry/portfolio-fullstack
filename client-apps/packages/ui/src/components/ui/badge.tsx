import type { ComponentProps } from "@solidjs/web"
import { cva, type VariantProps } from "class-variance-authority"
import { omit } from "solid-js"
import { cn } from "../../lib/utils.ts"

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-indigo-400/30 bg-indigo-500/15 text-indigo-200",
        secondary: "border-white/10 bg-white/5 text-slate-200",
        outline: "border-white/15 text-slate-300",
        success: "border-emerald-400/30 bg-emerald-400/15 text-emerald-300",
        warning: "border-amber-400/30 bg-amber-400/15 text-amber-200",
        error: "border-rose-400/30 bg-rose-500/15 text-rose-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export type BadgeProps = ComponentProps<"div"> &
  VariantProps<typeof badgeVariants> & {
    round?: boolean
    class?: string
  }

export function Badge(props: BadgeProps) {
  const others = omit(props, "class", "variant", "round")
  return (
    <div
      class={cn(
        badgeVariants({ variant: props.variant }),
        props.round && "rounded-full",
        props.class
      )}
      {...others}
    />
  )
}

export { badgeVariants }
