import { For, Show } from "solid-js"
import { cn } from "../../lib/utils.ts"
import { dismissToast, toastStore, type ToastRecord } from "../../lib/toast-store.ts"
import { Button } from "./button.tsx"

const kindStyles: Record<ToastRecord["kind"], string> = {
  success:
    "border-emerald-500/30 bg-slate-900 text-emerald-100 [.theme-light_&]:bg-white [.theme-light_&]:text-emerald-800",
  error:
    "border-rose-500/30 bg-slate-900 text-rose-100 [.theme-light_&]:bg-white [.theme-light_&]:text-rose-800",
  default:
    "border-white/10 bg-slate-900 text-slate-100 [.theme-light_&]:border-slate-200 [.theme-light_&]:bg-white [.theme-light_&]:text-slate-800",
}

/** Solid 2–native toasts (replaces `solid-sonner`, which targets Solid 1 / `solid-js/store`). */
export function Toaster() {
  return (
    <div
      class="pointer-events-none fixed top-4 right-4 z-[99999] flex w-full max-w-sm flex-col gap-2"
      aria-live="polite"
      aria-relevant="additions"
    >
      <For each={toastStore.items}>
        {(item) => (
          <div
            role="status"
            class={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-xl",
              kindStyles[item.kind]
            )}
          >
            <div class="min-w-0 flex-1">
              <p class="text-sm font-medium leading-snug">{item.message}</p>
              <Show when={item.description}>
                {(desc) => (
                  <p class="mt-1 text-xs opacity-80">{desc()}</p>
                )}
              </Show>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              class="shrink-0 opacity-70 hover:opacity-100"
              aria-label="Dismiss"
              onClick={() => dismissToast(item.id)}
            >
              ×
            </Button>
          </div>
        )}
      </For>
    </div>
  )
}