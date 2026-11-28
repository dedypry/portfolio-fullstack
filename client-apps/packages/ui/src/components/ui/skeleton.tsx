import type { ComponentProps, JSX } from "@solidjs/web"
import { Show, omit } from "solid-js"
import { cn } from "../../lib/utils.ts"

export type SkeletonProps = ComponentProps<"div"> & {
  visible?: boolean
  animate?: boolean
  children?: JSX.Element
  class?: string
}

export function Skeleton(props: SkeletonProps) {
  const others = omit(props, "class", "visible", "animate", "children")
  const isVisible = () => props.visible ?? true
  const shouldAnimate = () => props.animate ?? true

  return (
    <Show when={isVisible()} fallback={props.children}>
      <div
        aria-hidden="true"
        class={cn(
          "block shrink-0 rounded-2xl border border-white/10 bg-white/5",
          shouldAnimate() && "animate-pulse",
          props.class
        )}
        {...others}
      />
    </Show>
  )
}
