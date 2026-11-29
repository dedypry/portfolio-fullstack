import { createMemo, createSignal, Show } from "solid-js"
import { cn } from "~/lib/utils"
import { Button } from "./button.tsx"
import { Calendar } from "./calendar.tsx"
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx"

export type DateTimePickerProps = {
  label?: string
  /** `datetime-local` fragment, e.g. `2026-11-29T14:30` */
  value?: string
  onValueChange?: (value: string) => void
  isInvalid?: boolean
  errorMessage?: string
  description?: string
  class?: string
  placeholder?: string
  id?: string
  disabled?: boolean
}

const displayFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
})

function parseParts(value: string) {
  if (!value.trim()) {
    return { date: null as string | null, time: "09:00" }
  }
  const [date, rawTime = "09:00"] = value.split("T")
  const time = rawTime.slice(0, 5) || "09:00"
  return { date: date || null, time }
}

function combine(date: string | null, time: string) {
  if (!date) return ""
  return `${date}T${time}`
}

function ChevronDownIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class="shrink-0 opacity-70"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

export function DateTimePicker(props: DateTimePickerProps) {
  const [open, setOpen] = createSignal(false)
  const parts = createMemo(() => parseParts(props.value ?? ""))
  const invalid = () => Boolean(props.isInvalid || props.errorMessage)

  const displayLabel = createMemo(() => {
    const v = props.value?.trim()
    if (!v) return props.placeholder ?? "Pick a date"
    const { date, time } = parseParts(v)
    if (!date) return props.placeholder ?? "Pick a date"
    try {
      return displayFormat.format(new Date(`${date}T${time}:00`))
    } catch {
      return v
    }
  })

  const emit = (date: string | null, time: string) => {
    props.onValueChange?.(combine(date, time))
  }

  const defaultMonth = () =>
    parts().date?.slice(0, 7) ?? new Date().toISOString().slice(0, 7)

  const triggerClass = () =>
    cn(
      "h-auto min-h-[42px] w-full justify-between rounded-xl border px-3.5 py-2.5 text-sm font-normal shadow-none",
      "bg-slate-900/80 text-slate-100 hover:bg-slate-900/90 [.theme-light_&]:border-slate-200 [.theme-light_&]:bg-white/90 [.theme-light_&]:text-slate-900",
      invalid()
        ? "border-rose-500/70 aria-invalid:border-rose-500/70"
        : "border-white/10",
      !props.value?.trim() && "text-slate-500 [.theme-light_&]:text-slate-400"
    )

  const timeInputClass = () =>
    cn(
      "w-[7.25rem] shrink-0 rounded-xl border bg-slate-900/80 px-3 py-2.5 text-sm text-slate-100 outline-none transition",
      "appearance-none [&::-webkit-calendar-picker-indicator]:hidden",
      invalid()
        ? "border-rose-500/70 focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
        : "border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20",
      "[.theme-light_&]:border-slate-200 [.theme-light_&]:bg-white/90 [.theme-light_&]:text-slate-900"
    )

  return (
    <div class={cn("flex flex-col gap-1.5", props.class)}>
      <Show when={props.label}>
        <label
          for={props.id}
          class="text-xs font-medium leading-none text-slate-300 [.theme-light_&]:text-slate-700"
        >
          {props.label}
        </label>
      </Show>

      <div class="flex flex-wrap items-center gap-2">
        <div class="min-w-0 flex-1">
        <Popover open={open()} onOpenChange={setOpen}>
          <PopoverTrigger
            disabled={props.disabled}
            render={(part) => (
              <Button
                {...part}
                id={props.id}
                type="button"
                variant="outline"
                aria-invalid={invalid() ? "true" : undefined}
                class={triggerClass()}
              />
            )}
          >
            <span class="truncate">{displayLabel()}</span>
            <ChevronDownIcon />
          </PopoverTrigger>
          <PopoverContent class="w-auto p-0" align="start">
            <Calendar
              value={parts().date}
              defaultMonth={defaultMonth()}
              onValueChange={(selection) => {
                if (typeof selection !== "string") return
                emit(selection, parts().time)
                setOpen(false)
              }}
            />
          </PopoverContent>
        </Popover>
        </div>

        <input
          type="time"
          step="60"
          disabled={props.disabled}
          class={timeInputClass()}
          value={parts().time}
          aria-label="Publish time"
          onInput={(e: InputEvent & { currentTarget: HTMLInputElement }) => {
            const time = e.currentTarget.value.slice(0, 5) || "09:00"
            const date =
              parts().date ?? new Date().toISOString().slice(0, 10)
            emit(date, time)
          }}
        />

        <Show when={props.value?.trim()}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            class="text-slate-400 hover:text-white"
            disabled={props.disabled}
            onClick={() => props.onValueChange?.("")}
          >
            Clear
          </Button>
        </Show>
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