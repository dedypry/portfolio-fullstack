import type { ComponentProps } from "@solidjs/web"
import { omit } from "solid-js"
import { cn } from "../../lib/utils.ts"

export type SeparatorProps = ComponentProps<"div"> & {
  orientation?: "horizontal" | "vertical"
  class?: string
}

export function Separator(props: SeparatorProps) {
  const others = omit(props, "class", "orientation")
  const orientation = () => props.orientation ?? "horizontal"
  return (
    <div
      role="separator"
      aria-orientation={orientation()}
      class={cn(
        "shrink-0 bg-white/10 [.theme-light_&]:bg-slate-200",
        orientation() === "vertical" ? "h-full w-px" : "h-px w-full",
        props.class
      )}
      {...others}
    />
  )
}
