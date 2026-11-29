import type { ComponentProps } from "solid-js"
import { Show, splitProps } from "solid-js"

import { cn } from "@repo/ui/lib/utils"
import {
  TextField,
  TextFieldDescription,
  TextFieldErrorMessage,
  TextFieldLabel,
  TextFieldTextArea,
} from "./text-field"

export type TextAreaProps = Omit<
  ComponentProps<typeof TextFieldTextArea>,
  "value" | "class"
> & {
  label?: string
  value?: string
  onValueChange?: (value: string) => void
  isInvalid?: boolean
  errorMessage?: string
  description?: string
  required?: boolean
  class?: string
  textareaClass?: string
}

export function TextArea(props: TextAreaProps) {
  const [local, textareaProps] = splitProps(props, [
    "label",
    "value",
    "onValueChange",
    "isInvalid",
    "errorMessage",
    "description",
    "required",
    "class",
    "textareaClass",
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

      <TextFieldTextArea
        {...textareaProps}
        disabled={local.disabled}
        class={local.textareaClass}
      />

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
