import type { JSX } from "@solidjs/web"
import {
  Show,
  createContext,
  createSignal,
  useContext,
  type Accessor,
} from "solid-js"
import { cn } from "../../lib/utils.ts"

interface TabsContextValue {
  value: Accessor<string>
  onChange: (next: string) => void
}

const TabsContext = createContext<TabsContextValue>()

export interface TabsProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  class?: string
  children: JSX.Element
}

export function Tabs(props: TabsProps) {
  const [internal, setInternal] = createSignal(props.defaultValue ?? "")
  const currentValue = () => props.value ?? internal()
  const handleChange = (next: string) => {
    setInternal(next)
    props.onValueChange?.(next)
  }

  return (
    <TabsContext value={{ value: currentValue, onChange: handleChange }}>
      <div class={cn("flex flex-col gap-3", props.class)}>
        {props.children}
      </div>
    </TabsContext>
  )
}

export function TabsList(props: { class?: string; children: JSX.Element }) {
  return (
    <div
      role="tablist"
      class={cn(
        "inline-flex items-center rounded-xl border border-white/10 bg-slate-900 p-1",
        props.class
      )}
    >
      {props.children}
    </div>
  )
}

export function TabsTrigger(props: {
  value: string
  disabled?: boolean
  class?: string
  children: JSX.Element
}) {
  const ctx = useContext(TabsContext)
  const isSelected = () => ctx.value() === props.value

  return (
    <button
      type="button"
      role="tab"
      disabled={props.disabled}
      aria-selected={isSelected() ? "true" : "false"}
      onClick={() => ctx.onChange(props.value)}
      class={cn(
        "rounded-lg px-3 py-1.5 text-xs font-semibold transition outline-none disabled:pointer-events-none disabled:opacity-50",
        isSelected()
          ? "bg-indigo-500 text-white shadow-sm"
          : "text-slate-400 hover:text-white",
        props.class
      )}
    >
      {props.children}
    </button>
  )
}

export function TabsContent(props: {
  value: string
  class?: string
  children: JSX.Element
}) {
  const ctx = useContext(TabsContext)

  return (
    <Show when={ctx.value() === props.value}>
      <div role="tabpanel" class={cn("outline-none", props.class)}>
        {props.children}
      </div>
    </Show>
  )
}
