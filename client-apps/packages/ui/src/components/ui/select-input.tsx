import { Portal } from "@solidjs/web"
import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  onSettled,
} from "solid-js"
import { cn } from "../../lib/utils.ts"

export type SelectOptionObject = Record<string, unknown>
export type SelectOption = string | SelectOptionObject

interface NormalizedOption {
  value: string
  label: string
}

export type SelectInputProps<T extends SelectOption = SelectOption> = {
  label?: string
  name?: string
  options: T[]
  optionKey?: string
  optionTitle?: string
  value?: string | null
  onValueChange?: (value: string) => void
  onBlur?: () => void
  placeholder?: string
  required?: boolean
  disabled?: boolean
  isInvalid?: boolean
  errorMessage?: string
  description?: string
  class?: string
  triggerClass?: string
}

function normalizeOption(
  item: SelectOption,
  optionKey?: string,
  optionTitle?: string
): NormalizedOption {
  if (typeof item === "string") {
    return { value: item, label: item }
  }

  const rawValue =
    (optionKey ? item[optionKey] : undefined) ??
    item.value ??
    item.key ??
    item.id ??
    ""
  const rawLabel =
    (optionTitle ? item[optionTitle] : undefined) ??
    item.label ??
    item.title ??
    item.name ??
    rawValue

  return {
    value: String(rawValue),
    label: String(rawLabel),
  }
}

export function SelectInput<T extends SelectOption = SelectOption>(
  props: SelectInputProps<T>
) {
  const [open, setOpen] = createSignal(false)
  const [menuPos, setMenuPos] = createSignal<{
    top: number
    left: number
    width: number
  } | null>(null)
  let containerRef: HTMLDivElement | undefined
  let triggerRef: HTMLButtonElement | undefined
  let menuRef: HTMLDivElement | undefined

  const syncMenuPosition = () => {
    if (!triggerRef) return
    const rect = triggerRef.getBoundingClientRect()
    setMenuPos({
      top: rect.bottom + 6,
      left: rect.left,
      width: rect.width,
    })
  }

  const invalid = () => Boolean(props.isInvalid || props.errorMessage)

  const normalizedOptions = createMemo(() =>
    props.options.map((item) =>
      normalizeOption(item, props.optionKey, props.optionTitle)
    )
  )

  const selectedOption = createMemo(() => {
    if (props.value === null || props.value === undefined) return undefined
    return normalizedOptions().find((opt) => opt.value === props.value)
  })

  createEffect(
    () => open(),
    (isOpen) => {
      if (!isOpen) {
        setMenuPos(null)
        return
      }
      syncMenuPosition()
      const onReposition = () => syncMenuPosition()
      window.addEventListener("scroll", onReposition, true)
      window.addEventListener("resize", onReposition)
      onCleanup(() => {
        window.removeEventListener("scroll", onReposition, true)
        window.removeEventListener("resize", onReposition)
      })
    }
  )

  onSettled(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        open() &&
        containerRef &&
        !containerRef.contains(target) &&
        !menuRef?.contains(target)
      ) {
        setOpen(false)
        props.onBlur?.()
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open()) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  })

  const handleSelect = (val: string) => {
    if (val !== props.value) {
      props.onValueChange?.(val)
    }
    setOpen(false)
    props.onBlur?.()
  }

  return (
    <div
      ref={(el) => {
        containerRef = el
      }}
      class={cn("relative flex flex-col gap-1.5", props.class)}
    >
      <Show when={props.label}>
        <label class="text-xs leading-none font-medium text-slate-300 theme-light:text-slate-700">
          {props.label}
          <Show when={props.required}>
            <span class="ml-0.5 text-rose-400">*</span>
          </Show>
        </label>
      </Show>

      <Show when={props.name}>
        {(n) => <input type="hidden" name={n()} value={props.value ?? ""} />}
      </Show>

      <button
        ref={(el) => {
          triggerRef = el
        }}
        type="button"
        disabled={props.disabled}
        aria-haspopup="listbox"
        aria-expanded={open() ? "true" : "false"}
        aria-invalid={invalid() ? "true" : undefined}
        onClick={() => {
          if (!props.disabled) setOpen((v) => !v)
        }}
        class={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border bg-slate-900/80 px-3.5 py-2.5 text-left text-sm transition outline-none disabled:cursor-not-allowed disabled:opacity-50 theme-light:border-slate-200 theme-light:bg-white/90 theme-light:text-slate-900",
          invalid()
            ? "border-rose-500/70 focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
            : open()
              ? "border-indigo-500 ring-2 ring-indigo-500/20"
              : "border-white/10 hover:border-white/20 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20",
          props.triggerClass
        )}
      >
        <span
          class={cn(
            "truncate",
            !selectedOption() && "text-slate-500 theme-light:text-slate-400"
          )}
        >
          {selectedOption()?.label ?? props.placeholder ?? "Select option"}
        </span>
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class={cn(
            "shrink-0 text-slate-400 transition-transform duration-150",
            open() && "rotate-180"
          )}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <Show when={open() && menuPos()}>
        {(pos) => (
          <Portal>
            <div
              ref={(el) => {
                menuRef = el
              }}
              role="listbox"
              style={{
                position: "fixed",
                top: `${pos().top}px`,
                left: `${pos().left}px`,
                width: `${pos().width}px`,
              }}
              class="z-300 max-h-60 overflow-y-auto rounded-xl border border-white/15 bg-slate-900 p-1.5 shadow-2xl ring-1 ring-black/40 theme-light:border-slate-200 theme-light:bg-white"
            >
              <For each={normalizedOptions()}>
                {(opt) => {
                  const isSelected = () => opt.value === props.value
                  return (
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected() ? "true" : "false"}
                      onClick={() => handleSelect(opt.value)}
                      class={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition",
                        isSelected()
                          ? "bg-indigo-500/20 font-medium text-indigo-200 theme-light:bg-indigo-50 theme-light:text-indigo-700"
                          : "text-slate-200 hover:bg-white/10 theme-light:text-slate-700 theme-light:hover:bg-slate-100"
                      )}
                    >
                      <span class="truncate">{opt.label}</span>
                      <Show when={isSelected()}>
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2.4"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          class="shrink-0 text-indigo-400"
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      </Show>
                    </button>
                  )
                }}
              </For>
            </div>
          </Portal>
        )}
      </Show>

      <Show when={props.description}>
        <p class="text-[11px] text-slate-500">{props.description}</p>
      </Show>

      <Show when={props.errorMessage}>
        <p class="text-xs font-medium text-rose-400 theme-light:text-rose-600">
          {props.errorMessage}
        </p>
      </Show>
    </div>
  )
}
