import type { ComponentProps } from "@solidjs/web"
import { cva, type VariantProps } from "class-variance-authority"
import { omit } from "solid-js"
import { cn } from "../../lib/utils.ts"

const alertVariants = cva("relative w-full rounded-xl border px-4 py-3 text-sm", {
  variants: {
    variant: {
      default:
        "border-white/10 bg-white/[0.04] text-slate-200 [.theme-light_&]:border-slate-200 [.theme-light_&]:bg-slate-50 [.theme-light_&]:text-slate-800",
      destructive:
        "border-rose-500/30 bg-rose-500/10 text-rose-300 [.theme-light_&]:border-rose-200 [.theme-light_&]:bg-rose-50 [.theme-light_&]:text-rose-700",
      success:
        "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 [.theme-light_&]:border-emerald-200 [.theme-light_&]:bg-emerald-50 [.theme-light_&]:text-emerald-700",
      warning:
        "border-amber-500/30 bg-amber-500/10 text-amber-200 [.theme-light_&]:border-amber-200 [.theme-light_&]:bg-amber-50 [.theme-light_&]:text-amber-800",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

export type AlertProps = ComponentProps<"div"> &
  VariantProps<typeof alertVariants> & {
    class?: string
  }

export function Alert(props: AlertProps) {
  const others = omit(props, "class", "variant")
  return (
    <div
      role="alert"
      class={cn(alertVariants({ variant: props.variant }), props.class)}
      {...others}
    />
  )
}

export function AlertTitle(props: ComponentProps<"h5"> & { class?: string }) {
  const others = omit(props, "class")
  return (
    <h5
      class={cn("mb-1 font-semibold leading-none tracking-tight", props.class)}
      {...others}
    />
  )
}

export function AlertDescription(
  props: ComponentProps<"div"> & { class?: string }
) {
  const others = omit(props, "class")
  return (
    <div class={cn("text-sm [&_p]:leading-relaxed", props.class)} {...others} />
  )
}

export { alertVariants }
