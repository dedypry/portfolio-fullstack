import type { JSX } from "@solidjs/web"
import { Show, createUniqueId } from "solid-js"
import { cn } from "../../lib/utils.ts"

export interface SwitchProps {
  id?: string
  name?: string
  checked?: boolean
  onChange?: (checked: boolean) => void
  onBlur?: () => void
  label?: JSX.Element
  description?: string
  disabled?: boolean
  class?: string
}

export function Switch(props: SwitchProps) {
  const autoId = createUniqueId()
  const switchId = () => props.id ?? autoId

  const toggle = () => {
    if (props.disabled) return
    props.onChange?.(!props.checked)
    props.onBlur?.()
  }

  return (
    <div class={cn("flex items-center gap-3", props.class)}>
      <Show when={props.name}>
        {(n) => (
          <input
            type="hidden"
            name={n()}
            value={props.checked ? "true" : "false"}
          />
        )}
      </Show>
      <button
        id={switchId()}
        type="button"
        role="switch"
        aria-checked={props.checked ? "true" : "false"}
        disabled={props.disabled}
        onClick={toggle}
        class={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 disabled:cursor-not-allowed disabled:opacity-50",
          props.checked
            ? "bg-indigo-500"
            : "bg-slate-700 [.theme-light_&]:bg-slate-300"
        )}
      >
        <span
          aria-hidden="true"
          class={cn(
            "pointer-events-none block h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-150",
            props.checked ? "translate-x-5" : "translate-x-0"
          )}
        />
      </button>

      <Show when={props.label || props.description}>
        <label
          for={switchId()}
          class={cn(
            "flex flex-col gap-0.5 select-none",
            props.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
          )}
        >
          <Show when={props.label}>
            <span class="text-sm font-medium text-slate-200 [.theme-light_&]:text-slate-800">
              {props.label}
            </span>
          </Show>
          <Show when={props.description}>
            <span class="text-xs text-slate-400">{props.description}</span>
          </Show>
        </label>
      </Show>
    </div>
  )
}
