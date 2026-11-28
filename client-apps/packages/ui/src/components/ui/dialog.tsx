import { Portal, type JSX } from "@solidjs/web"
import { Show, onSettled } from "solid-js"
import { cn } from "../../lib/utils.ts"

export interface DialogProps {
  open: boolean
  onOpenChange?: (open: boolean) => void
  children: JSX.Element
}

export function Dialog(props: DialogProps) {
  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && props.open) {
        props.onOpenChange?.(false)
      }
    }
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
    }
  })

  return (
    <Show when={props.open}>
      <Portal>
        <div
          role="dialog"
          aria-modal="true"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => props.onOpenChange?.(false)}
            class="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
          />
          <div class="relative z-10 w-full max-w-lg">{props.children}</div>
        </div>
      </Portal>
    </Show>
  )
}

export function DialogContent(props: { class?: string; children: JSX.Element }) {
  return (
    <div
      class={cn(
        "rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl",
        props.class
      )}
    >
      {props.children}
    </div>
  )
}

export function DialogHeader(props: { class?: string; children: JSX.Element }) {
  return (
    <div class={cn("mb-4 flex flex-col gap-1.5", props.class)}>
      {props.children}
    </div>
  )
}

export function DialogTitle(props: { class?: string; children: JSX.Element }) {
  return (
    <h3 class={cn("text-lg font-semibold text-white", props.class)}>
      {props.children}
    </h3>
  )
}

export function DialogDescription(props: {
  class?: string
  children: JSX.Element
}) {
  return (
    <p class={cn("text-sm text-slate-400", props.class)}>{props.children}</p>
  )
}

export function DialogFooter(props: { class?: string; children: JSX.Element }) {
  return (
    <div
      class={cn("mt-6 flex flex-wrap justify-end gap-2", props.class)}
    >
      {props.children}
    </div>
  )
}
