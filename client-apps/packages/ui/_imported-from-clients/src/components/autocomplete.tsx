import { Plus } from "lucide-solid"
import { Show, createMemo, createSignal, splitProps } from "solid-js"

import { cn } from "@repo/ui/lib/utils"
import {
  Combobox,
  ComboboxContent,
  ComboboxControl,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxItemLabel,
  ComboboxTrigger,
} from "./combobox"
import type { SelectOption } from "./select-input"

type NormalizedOption = {
  value: string
  label: string
  isCreate?: boolean
  rawInput?: string
}

export type AutocompleteProps<T extends SelectOption = SelectOption> = {
  label?: string
  options: T[]
  optionKey?: string
  optionTitle?: string
  value?: string | null
  onValueChange?: (value: string) => void
  onCreateOption?: (inputValue: string) => void | Promise<void>
  createLabel?: (inputValue: string) => string
  placeholder?: string
  required?: boolean
  disabled?: boolean
  isInvalid?: boolean
  errorMessage?: string
  class?: string
  controlClass?: string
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

export function Autocomplete<T extends SelectOption = SelectOption>(
  props: AutocompleteProps<T>,
) {
  const [local] = splitProps(props, [
    "label",
    "options",
    "optionKey",
    "optionTitle",
    "value",
    "onValueChange",
    "onCreateOption",
    "createLabel",
    "placeholder",
    "required",
    "disabled",
    "isInvalid",
    "errorMessage",
    "class",
    "controlClass",
  ])

  const [inputText, setInputText] = createSignal("")
  const [isCreating, setIsCreating] = createSignal(false)

  const invalid = () => Boolean(local.isInvalid ?? local.errorMessage)

  const normalizedOptions = createMemo(() =>
    local.options.map((item) =>
      normalizeOption(item, local.optionKey, local.optionTitle),
    ),
  )

  const displayedOptions = createMemo<NormalizedOption[]>(() => {
    const base = normalizedOptions()
    const query = inputText().trim()

    if (!local.onCreateOption || !query) {
      return base
    }

    const exists = base.some(
      (opt) => opt.label.toLowerCase() === query.toLowerCase(),
    )
    if (exists) {
      return base
    }

    const createText = local.createLabel
      ? local.createLabel(query)
      : `Tambah "${query}"`

    return [
      ...base,
      {
        value: `__create__:${query}`,
        label: createText,
        isCreate: true,
        rawInput: query,
      },
    ]
  })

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

      <Combobox<NormalizedOption>
        value={selectedOption()}
        onInputChange={setInputText}
        onChange={async (opt) => {
          if (!opt) return
          if (opt.isCreate && opt.rawInput && local.onCreateOption) {
            setIsCreating(true)
            try {
              await local.onCreateOption(opt.rawInput)
              setInputText("")
            } finally {
              setIsCreating(false)
            }
            return
          }
          local.onValueChange?.(opt.value)
        }}
        options={displayedOptions()}
        optionValue="value"
        optionTextValue="label"
        optionLabel="label"
        placeholder={local.placeholder ?? "Cari atau pilih..."}
        disabled={local.disabled || isCreating()}
        validationState={invalid() ? "invalid" : "valid"}
        itemComponent={(itemProps) => (
          <ComboboxItem
            item={itemProps.item}
            class={cn(
              itemProps.item.rawValue.isCreate
              && "text-primary font-semibold border-t mt-1 pt-2",
            )}
          >
            <ComboboxItemLabel class="flex items-center gap-1.5">
              <Show when={itemProps.item.rawValue.isCreate}>
                <Plus class="size-3.5 shrink-0" />
              </Show>
              <span>{itemProps.item.rawValue.label}</span>
            </ComboboxItemLabel>
            <Show when={!itemProps.item.rawValue.isCreate}>
              <ComboboxItemIndicator />
            </Show>
          </ComboboxItem>
        )}
      >
        <ComboboxControl
          aria-label={local.label}
          class={cn(
            "border-input bg-transparent transition-colors focus-within:border-primary",
            invalid() && "border-error-foreground text-error-foreground",
            local.controlClass,
          )}
        >
          <ComboboxInput />
          <ComboboxTrigger />
        </ComboboxControl>
        <ComboboxContent />
      </Combobox>

      <Show when={local.errorMessage}>
        <p class="text-xs text-rose-600 dark:text-rose-400 font-medium pt-0.5">
          {local.errorMessage}
        </p>
      </Show>
    </div>
  )
}
