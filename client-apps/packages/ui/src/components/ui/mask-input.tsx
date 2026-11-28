import type { JSX } from "@solidjs/web"
import { Show, createMemo, createUniqueId } from "solid-js"
import { cn } from "../../lib/utils.ts"

export type MaskInputMode = "currency" | "number"

export type MaskInputProps = {
  label?: string
  name?: string
  id?: string
  value?: number | string | null
  onValueChange?: (value: number) => void
  onClear?: () => void
  onBlur?: JSX.EventHandler<HTMLInputElement, FocusEvent>
  mode?: MaskInputMode
  prefix?: string
  isInvalid?: boolean
  errorMessage?: string
  description?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
  class?: string
  inputClass?: string
}

function parseDigits(raw: string): number {
  const digits = raw.replace(/\D/g, "")
  if (!digits) return 0
  return Number(digits)
}

function formatNumberId(num: number): string {
  return new Intl.NumberFormat("id-ID").format(num)
}

export function MaskInput(props: MaskInputProps) {
  const autoId = createUniqueId()
  const inputId = () => props.id ?? autoId
  const mode = () => props.mode ?? "currency"
  const resolvedPrefix = () =>
    props.prefix !== undefined
      ? props.prefix
      : mode() === "currency"
        ? "Rp"
        : undefined
  const invalid = () => Boolean(props.isInvalid || props.errorMessage)

  const formattedValue = createMemo(() => {
    if (
      props.value === null ||
      props.value === undefined ||
      props.value === ""
    ) {
      return ""
    }
    const numeric =
      typeof props.value === "number"
        ? props.value
        : parseDigits(String(props.value))
    if (Number.isNaN(numeric)) return ""
    if (numeric === 0) {
      return props.value === 0 ? "0" : ""
    }
    return formatNumberId(numeric)
  })

  const handleInput: JSX.EventHandler<HTMLInputElement, InputEvent> = (e) => {
    const input = e.currentTarget
    const digits = input.value.replace(/\D/g, "")

    if (!digits) {
      input.value = ""
      if (props.onClear) {
        props.onClear()
      } else {
        props.onValueChange?.(0)
      }
      return
    }

    const numeric = Number(digits)
    input.value = formatNumberId(numeric)
    props.onValueChange?.(numeric)
  }

  return (
    <div class={cn("flex flex-col gap-1.5", props.class)}>
      <Show when={props.label}>
        <label
          for={inputId()}
          class="text-xs font-medium leading-none text-slate-300 [.theme-light_&]:text-slate-700"
        >
          {props.label}
          <Show when={props.required}>
            <span class="ml-0.5 text-rose-400">*</span>
          </Show>
        </label>
      </Show>

      <div class="relative">
        <Show when={resolvedPrefix()}>
          <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 select-none text-xs font-semibold text-slate-400">
            {resolvedPrefix()}
          </span>
        </Show>

        <input
          id={inputId()}
          name={props.name}
          type="text"
          inputmode="numeric"
          placeholder={props.placeholder}
          disabled={props.disabled}
          aria-invalid={invalid() ? "true" : undefined}
          value={formattedValue()}
          onInput={handleInput}
          onBlur={props.onBlur}
          class={cn(
            "w-full rounded-xl border bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50 [.theme-light_&]:border-slate-200 [.theme-light_&]:bg-white/90 [.theme-light_&]:text-slate-900",
            invalid()
              ? "border-rose-500/70 focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
              : "border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20",
            Boolean(resolvedPrefix()) && "pl-10",
            props.inputClass
          )}
        />
      </div>

      <Show when={props.description}>
        <p class="text-[11px] text-slate-500">{props.description}</p>
      </Show>

      <Show when={props.errorMessage}>
        <p class="text-xs font-medium text-rose-400 [.theme-light_&]:text-rose-600">
          {props.errorMessage}
        </p>
      </Show>
    </div>
  )
}
