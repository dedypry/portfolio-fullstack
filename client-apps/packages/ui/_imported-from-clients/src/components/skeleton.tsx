import type { ComponentProps } from "solid-js"
import { Show, splitProps } from "solid-js"

import { cn } from "@repo/ui/lib/utils"

type SkeletonProps = ComponentProps<"div"> & {
  visible?: boolean
  animate?: boolean
  radius?: number
  height?: number
  width?: number
}

const Skeleton = (props: SkeletonProps) => {
  const [local, others] = splitProps(props, [
    "class",
    "visible",
    "animate",
    "radius",
    "height",
    "width",
    "children",
  ])

  const isVisible = () => local.visible ?? true

  return (
    <Show when={isVisible()} fallback={local.children}>
      <div
        aria-hidden="true"
        class={cn(
          "block shrink-0 rounded-md bg-slate-200 dark:bg-slate-700",
          (local.animate ?? true) && "animate-pulse",
          local.class,
        )}
        {...others}
      />
    </Show>
  )
}

export { Skeleton }
