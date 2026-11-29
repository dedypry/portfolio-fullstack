import type { ComponentProps, JSX } from "solid-js"
import { Show, splitProps } from "solid-js"

import { cn } from "@repo/ui/lib/utils"
import {
  TextField,
  TextFieldDescription,
  TextFieldErrorMessage,
  TextFieldInput,
  TextFieldLabel,
} from "./text-field"

export type TextInputProps = Omit<
  ComponentProps<typeof TextFieldInput>,
  "value" | "class"
> & {
  label?: string
  value?: string
  onValueChange?: (value: string) => void
  isInvalid?: boolean
  errorMessage?: string
  description?: string
  leftIcon?: JSX.Element
  rightElement?: JSX.Element
  required?: boolean
  class?: string
  inputClass?: string
}

export function TextInput(props: TextInputProps) {
  const [local, inputProps] = splitProps(props, [
    "label",
    "value",
    "onValueChange",
    "isInvalid",
    "errorMessage",
    "description",
    "leftIcon",
    "rightElement",
    "required",
    "class",
    "inputClass",
    "disabled",
  ])

  const invalid = () => Boolean(local.isInvalid ?? local.errorMessage)

  return (
    <TextField
      value={local.value ?? ""}
      onChange={local.onValueChange}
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
        <Show when={local.leftIcon}>
          <div class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
            {local.leftIcon}
          </div>
        </Show>

        <TextFieldInput
          {...inputProps}
          disabled={local.disabled}
          class={cn(
            local.leftIcon && "pl-10",
            local.rightElement && "pr-10",
            local.inputClass,
          )}
        />

        <Show when={local.rightElement}>
          <div class="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
            {local.rightElement}
          </div>
        </Show>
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
