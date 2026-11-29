import { Show, splitProps } from "solid-js"
import { cn } from "@repo/ui/lib/utils"
import { MaskInput } from "./mask-input"

export type PriceRangeInputProps = {
  label?: string
  min?: number | "" | null
  max?: number | "" | null
  onMinChange?: (value: number | "") => void
  onMaxChange?: (value: number | "") => void
  minPlaceholder?: string
  maxPlaceholder?: string
  disabled?: boolean
  class?: string
  inputClass?: string
}

export function PriceRangeInput(props: PriceRangeInputProps) {
  const [local] = splitProps(props, [
    "label",
    "min",
    "max",
    "onMinChange",
    "onMaxChange",
    "minPlaceholder",
    "maxPlaceholder",
    "disabled",
    "class",
    "inputClass",
  ])

  const labelText = () => local.label ?? "Rentang Harga"

  return (
    <div class={cn("flex flex-wrap items-center gap-3 text-xs", local.class)}>
      <Show when={labelText()}>
        <span class="font-semibold text-muted-foreground shrink-0">
          {labelText()}:
        </span>
      </Show>

      <div class="flex items-center gap-2">
        <MaskInput
          mode="currency"
          placeholder={local.minPlaceholder ?? "Min"}
          value={local.min ?? ""}
          onValueChange={(val) => local.onMinChange?.(val)}
          onClear={() => local.onMinChange?.("")}
          disabled={local.disabled}
          class="w-36"
          inputClass={cn("h-8 text-xs", local.inputClass)}
        />
        <span class="text-muted-foreground">-</span>
        <MaskInput
          mode="currency"
          placeholder={local.maxPlaceholder ?? "Max"}
          value={local.max ?? ""}
          onValueChange={(val) => local.onMaxChange?.(val)}
          onClear={() => local.onMaxChange?.("")}
          disabled={local.disabled}
          class="w-36"
          inputClass={cn("h-8 text-xs", local.inputClass)}
        />
      </div>
    </div>
  )
}
