import type { ComponentProps, JSX } from "@solidjs/web"
import { Show, createUniqueId, omit } from "solid-js"
import { cn } from "../../lib/utils.ts"

export type TextInputProps = Omit<
  ComponentProps<"input">,
  "value" | "class" | "onInput"
> & {
  label?: string
  value?: string
  onValueChange?: (value: string) => void
  onInput?: JSX.EventHandlerUnion<HTMLInputElement, InputEvent>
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
  const id = createUniqueId()
  const inputProps = omit(
    props,
    "label",
    "value",
    "onValueChange",
    "onInput",
    "isInvalid",
    "errorMessage",
    "description",
    "leftIcon",
    "rightElement",
    "required",
    "class",
    "inputClass",
    "id"
  )

  const inputId = () => props.id ?? id
  const invalid = () => Boolean(props.isInvalid || props.errorMessage)

  const handleInput: JSX.EventHandler<HTMLInputElement, InputEvent> = (e) => {
    props.onValueChange?.(e.currentTarget.value)
    if (typeof props.onInput === "function") {
      props.onInput(e)
    }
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
        <Show when={props.leftIcon}>
          <div class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
            {props.leftIcon}
          </div>
        </Show>

        <input
          id={inputId()}
          value={props.value ?? ""}
          aria-invalid={invalid() ? "true" : undefined}
          onInput={handleInput}
          class={cn(
            "w-full rounded-xl border bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50 [.theme-light_&]:border-slate-200 [.theme-light_&]:bg-white/90 [.theme-light_&]:text-slate-900 [.theme-light_&]:placeholder:text-slate-400",
            invalid()
              ? "border-rose-500/70 focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20"
              : "border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20",
            Boolean(props.leftIcon) && "pl-10",
            Boolean(props.rightElement) && "pr-10",
            props.inputClass
          )}
          {...inputProps}
        />

        <Show when={props.rightElement}>
          <div class="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center">
            {props.rightElement}
          </div>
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
