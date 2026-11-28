import type { ComponentProps } from "@solidjs/web"
import { omit } from "solid-js"
import { cn } from "../../lib/utils.ts"

export type LabelProps = ComponentProps<"label"> & {
  class?: string
}

export function Label(props: LabelProps) {
  const others = omit(props, "class")
  return (
    <label
      class={cn(
        "text-xs font-semibold leading-none tracking-wider text-slate-300 uppercase peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
        props.class
      )}
      {...others}
    />
  )
}
