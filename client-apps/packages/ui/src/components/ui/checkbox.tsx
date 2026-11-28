import type { JSX } from "@solidjs/web"
import { Show, createUniqueId } from "solid-js"
import { cn } from "../../lib/utils.ts"

export interface CheckboxProps {
  id?: string
  name?: string
  checked?: boolean
  onChange?: (checked: boolean) => void
  onBlur?: JSX.EventHandler<HTMLInputElement, FocusEvent>
  label?: JSX.Element
  description?: string
  disabled?: boolean
  isInvalid?: boolean
  errorMessage?: string
  class?: string
}

export function Checkbox(props: CheckboxProps) {
  const autoId = createUniqueId()
  const inputId = () => props.id ?? autoId
  const invalid = () => Boolean(props.isInvalid || props.errorMessage)

  return (
    <div class={cn("flex flex-col gap-1", props.class)}>
      <label
        for={inputId()}
        class={cn(
          "inline-flex items-start gap-2.5 select-none",
          props.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
        )}
      >
        <input
          id={inputId()}
          name={props.name}
          type="checkbox"
          checked={Boolean(props.checked)}
          disabled={props.disabled}
          aria-invalid={invalid() ? "true" : undefined}
          onChange={(e) => props.onChange?.(e.currentTarget.checked)}
          onBlur={props.onBlur}
          class="peer sr-only"
        />
        <span
          aria-hidden="true"
          class={cn(
            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-400/60",
            props.checked
              ? "border-indigo-500 bg-indigo-500 text-white"
              : invalid()
                ? "border-rose-500/70 bg-slate-900"
                : "border-white/25 bg-slate-900 [.theme-light_&]:border-slate-300 [.theme-light_&]:bg-white"
          )}
        >
          <Show when={props.checked}>
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </Show>
        </span>
        <Show when={props.label || props.description}>
          <span class="flex flex-col gap-0.5">
            <Show when={props.label}>
              <span class="text-sm font-medium text-slate-200 [.theme-light_&]:text-slate-800">
                {props.label}
              </span>
            </Show>
            <Show when={props.description}>
              <span class="text-xs text-slate-400">{props.description}</span>
            </Show>
          </span>
        </Show>
      </label>

      <Show when={props.errorMessage}>
        <p class="text-xs font-medium text-rose-400">{props.errorMessage}</p>
      </Show>
    </div>
  )
}
