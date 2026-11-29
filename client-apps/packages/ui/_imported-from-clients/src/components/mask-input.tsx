import type { JSX } from "solid-js"
import { Show, createMemo, splitProps } from "solid-js"

import { cn } from "@repo/ui/lib/utils"
import {
  TextField,
  TextFieldDescription,
  TextFieldErrorMessage,
  TextFieldInput,
  TextFieldLabel,
} from "./text-field"

export type MaskInputMode = "currency" | "number"

export type MaskInputProps = {
  label?: string
  name?: string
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
  const [local] = splitProps(props, [
    "label",
    "name",
    "value",
    "onValueChange",
    "onClear",
    "onBlur",
    "mode",
    "prefix",
    "isInvalid",
    "errorMessage",
    "description",
    "placeholder",
    "required",
    "disabled",
    "class",
    "inputClass",
  ])

  const mode = () => local.mode ?? "currency"
  const resolvedPrefix = () =>
    local.prefix !== undefined ? local.prefix : mode() === "currency" ? "Rp" : undefined

  const invalid = () => Boolean(local.isInvalid ?? local.errorMessage)

  const formattedValue = createMemo(() => {
    if (local.value === null || local.value === undefined || local.value === "") {
      return ""
    }
    const numeric =
      typeof local.value === "number" ? local.value : parseDigits(String(local.value))
    if (Number.isNaN(numeric) || numeric === 0) {
      return local.value === 0 ? "0" : ""
    }
    return formatNumberId(numeric)
  })

  const handleInput: JSX.EventHandler<HTMLInputElement, InputEvent> = (e) => {
    const input = e.currentTarget
    const raw = input.value
    const digits = raw.replace(/\D/g, "")

    if (!digits) {
      input.value = ""
      if (local.onClear) {
        local.onClear()
      } else {
        local.onValueChange?.(0)
      }
      return
    }

    const numeric = Number(digits)
    const formatted = formatNumberId(numeric)
    input.value = formatted
    local.onValueChange?.(numeric)
  }

  return (
    <TextField
      value={formattedValue()}
      validationState={invalid() ? "invalid" : "valid"}
      required={local.required}
      disabled={local.disabled}
      class={cn("gap-1.5", local.class)}
    >
      <Show when={local.label}>
        <TextFieldLabel class="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider leading-none">
          {local.label}
          <Show when={local.required}>
            <span class="ml-0.5 text-destructive">*</span>
          </Show>
        </TextFieldLabel>
      </Show>

      <div class="relative">
        <Show when={resolvedPrefix()}>
          <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground pointer-events-none select-none">
            {resolvedPrefix()}
          </span>
        </Show>

        <TextFieldInput
          name={local.name}
          type="text"
          inputMode="numeric"
          placeholder={local.placeholder}
          disabled={local.disabled}
          value={formattedValue()}
          onInput={handleInput}
          onBlur={local.onBlur}
          class={cn(resolvedPrefix() && "pl-10", local.inputClass)}
        />
      </div>

      <Show when={local.description}>
        <TextFieldDescription>{local.description}</TextFieldDescription>
      </Show>

      <Show when={local.errorMessage}>
        <TextFieldErrorMessage class="text-xs text-rose-600 dark:text-rose-400 font-medium pt-0.5">
          {local.errorMessage}
        </TextFieldErrorMessage>
      </Show>
    </TextField>
  )
}
