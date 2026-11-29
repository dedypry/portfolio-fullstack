import type { ComponentProps, JSX } from "@solidjs/web"
import {
  Show,
  createContext,
  createSignal,
  omit,
  onSettled,
  useContext,
  type Accessor,
} from "solid-js"
import { cn } from "../../lib/utils.ts"

interface DropdownMenuContextValue {
  open: Accessor<boolean>
  setOpen: (next: boolean) => void
  toggle: () => void
}

const DropdownMenuContext = createContext<DropdownMenuContextValue>()

export interface DropdownMenuProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  class?: string
  children: JSX.Element
}

export function DropdownMenu(props: DropdownMenuProps) {
  const [internalOpen, setInternalOpen] = createSignal(false)
  let rootRef: HTMLDivElement | undefined

  const isOpen = () => props.open ?? internalOpen()
  const setOpen = (next: boolean) => {
    setInternalOpen(next)
    props.onOpenChange?.(next)
  }
  const toggle = () => setOpen(!isOpen())

  onSettled(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (isOpen() && rootRef && !rootRef.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen()) {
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

  return (
    <DropdownMenuContext value={{ open: isOpen, setOpen, toggle }}>
      <div
        ref={(el) => {
          rootRef = el
        }}
        class={cn("relative inline-block", props.class)}
      >
        {props.children}
      </div>
    </DropdownMenuContext>
  )
}

export function DropdownMenuTrigger(
  props: ComponentProps<"button"> & { class?: string }
) {
  const ctx = useContext(DropdownMenuContext)
  const others = omit(props, "class", "onClick")

  return (
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={ctx.open() ? "true" : "false"}
      onClick={() => ctx.toggle()}
      class={cn("outline-none", props.class)}
      {...others}
    />
  )
}

export function DropdownMenuContent(props: {
  align?: "left" | "right"
  class?: string
  children: JSX.Element
}) {
  const ctx = useContext(DropdownMenuContext)
  const align = () => props.align ?? "right"

  return (
    <Show when={ctx.open()}>
      <div
        role="menu"
        class={cn(
          "absolute top-full z-50 mt-2 min-w-56 overflow-hidden rounded-2xl border border-white/10 bg-slate-900 p-1.5 shadow-2xl ring-1 ring-black/40 [.theme-light_&]:border-slate-200 [.theme-light_&]:bg-white",
          align() === "left" ? "left-0" : "right-0",
          props.class
        )}
      >
        {props.children}
      </div>
    </Show>
  )
}

export function DropdownMenuLabel(props: {
  class?: string
  children: JSX.Element
}) {
  return <div class={cn("px-3 py-2.5", props.class)}>{props.children}</div>
}

export function DropdownMenuItem(props: {
  variant?: "default" | "destructive"
  disabled?: boolean
  href?: string
  onSelect?: () => void
  class?: string
  children: JSX.Element
}) {
  const ctx = useContext(DropdownMenuContext)

  const handleClick = () => {
    if (props.disabled) return
    ctx.setOpen(false)
    props.onSelect?.()
  }

  const className = cn(
    "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition outline-none disabled:pointer-events-none disabled:opacity-50",
    props.variant === "destructive"
      ? "text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 [.theme-light_&]:text-rose-600 [.theme-light_&]:hover:bg-rose-50"
      : "text-slate-200 hover:bg-white/10 hover:text-white [.theme-light_&]:text-slate-700 [.theme-light_&]:hover:bg-slate-100",
    props.class
  )

  if (props.href) {
    return (
      <a
        href={props.href}
        role="menuitem"
        class={className}
        onClick={handleClick}
      >
        {props.children}
      </a>
    )
  }

  return (
    <button
      type="button"
      role="menuitem"
      disabled={props.disabled}
      onClick={handleClick}
      class={className}
    >
      {props.children}
    </button>
  )
}

export function DropdownMenuSeparator(props: { class?: string }) {
  return (
    <div
      role="separator"
      class={cn(
        "my-1 h-px bg-white/10 [.theme-light_&]:bg-slate-200",
        props.class
      )}
    />
  )
}
