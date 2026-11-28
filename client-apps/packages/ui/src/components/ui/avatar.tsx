import type { ComponentProps } from "@solidjs/web"
import { Show, createSignal, omit } from "solid-js"
import { cn } from "../../lib/utils.ts"

export function Avatar(props: ComponentProps<"div"> & { class?: string }) {
  const others = omit(props, "class")
  return (
    <div
      class={cn(
        "relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/10 bg-slate-900",
        props.class
      )}
      {...others}
    />
  )
}

export function AvatarImage(
  props: ComponentProps<"img"> & { class?: string }
) {
  const [failed, setFailed] = createSignal(false)
  const others = omit(props, "class", "onError")
  return (
    <Show when={!failed() && props.src}>
      <img
        onError={() => setFailed(true)}
        class={cn(
          "absolute inset-0 z-10 aspect-square h-full w-full object-cover",
          props.class
        )}
        {...others}
      />
    </Show>
  )
}

export function AvatarFallback(
  props: ComponentProps<"div"> & { class?: string }
) {
  const others = omit(props, "class")
  return (
    <div
      class={cn(
        "flex h-full w-full items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-200",
        props.class
      )}
      {...others}
    />
  )
}
