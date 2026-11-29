import { Show, createMemo, splitProps } from "solid-js"

import { cn } from "@repo/ui/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select"

export type SelectOptionObject = Record<string, unknown>
export type SelectOption = string | SelectOptionObject

type NormalizedOption = {
  value: string
  label: string
}

export type SelectInputProps<T extends SelectOption = SelectOption> = {
  label?: string
  options: T[]
  optionKey?: string
  optionTitle?: string
  value?: string | null
  onValueChange?: (value: string) => void
  placeholder?: string
  required?: boolean
  disabled?: boolean
  isInvalid?: boolean
  errorMessage?: string
  class?: string
  triggerClass?: string
}

function normalizeOption(
  item: SelectOption,
  optionKey?: string,
  optionTitle?: string,
): NormalizedOption {
  if (typeof item === "string") {
    return { value: item, label: item }
  }

  const rawValue =
    (optionKey ? item[optionKey] : undefined)
    ?? item.value
    ?? item.key
    ?? item.id
    ?? ""
  const rawLabel =
    (optionTitle ? item[optionTitle] : undefined)
    ?? item.label
    ?? item.title
    ?? item.name
    ?? rawValue

  return {
    value: String(rawValue),
    label: String(rawLabel),
  }
}

export function SelectInput<T extends SelectOption = SelectOption>(
  props: SelectInputProps<T>,
) {
  const [local] = splitProps(props, [
    "label",
    "options",
    "optionKey",
    "optionTitle",
    "value",
    "onValueChange",
    "placeholder",
    "required",
    "disabled",
    "isInvalid",
    "errorMessage",
    "class",
    "triggerClass",
  ])

  const invalid = () => Boolean(local.isInvalid ?? local.errorMessage)

  const normalizedOptions = createMemo(() =>
    local.options.map((item) =>
      normalizeOption(item, local.optionKey, local.optionTitle),
    ),
  )

  const selectedOption = createMemo(() => {
    if (local.value === null || local.value === undefined) return undefined
    return normalizedOptions().find((opt) => opt.value === local.value)
  })

  return (
    <div class={cn("flex flex-col gap-1.5", local.class)}>
      <Show when={local.label}>
        <label class="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider block leading-none">
          {local.label}
          <Show when={local.required}>
            <span class="ml-0.5 text-destructive">*</span>
          </Show>
        </label>
      </Show>

      <Select<NormalizedOption>
        value={selectedOption()}
        onChange={(opt) => {
          if (opt && opt.value !== local.value) {
            local.onValueChange?.(opt.value)
          }
        }}
        options={normalizedOptions()}
        optionValue="value"
        optionTextValue="label"
        placeholder={local.placeholder}
        disabled={local.disabled}
        validationState={invalid() ? "invalid" : "valid"}
        itemComponent={(itemProps) => (
          <SelectItem item={itemProps.item}>
            {itemProps.item.rawValue.label}
          </SelectItem>
        )}
      >
        <SelectTrigger
          class={cn(
            "h-10 text-sm",
            invalid() && "border-error-foreground text-error-foreground",
            local.triggerClass,
          )}
        >
          <SelectValue<NormalizedOption>>
            {(state) => state.selectedOption()?.label ?? local.placeholder ?? ""}
          </SelectValue>
        </SelectTrigger>
        <SelectContent />
      </Select>

      <Show when={local.errorMessage}>
        <p class="text-xs text-rose-600 dark:text-rose-400 font-medium pt-0.5">
          {local.errorMessage}
        </p>
      </Show>
    </div>
  )
}
