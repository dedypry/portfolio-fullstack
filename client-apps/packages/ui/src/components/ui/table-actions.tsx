import type { JSX } from "@solidjs/web"
import { For, Show } from "solid-js"
import { cn } from "../../lib/utils.ts"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx"

export type TableActionItem = {
  label: string
  icon?: JSX.Element
  onClick?: () => void
  href?: string
  destructive?: boolean
  disabled?: boolean
  hidden?: boolean
}

export type TableActionsProps = {
  actions: TableActionItem[]
  ariaLabel?: string
  class?: string
  contentClass?: string
}

function MoreIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      class="size-4"
      aria-hidden="true"
    >
      <circle cx="12" cy="5" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="12" cy="19" r="1.75" />
    </svg>
  )
}

/** Row actions menu (ported from POS clients). */
export function TableActions(props: TableActionsProps) {
  const visibleActions = () => props.actions.filter((action) => !action.hidden)

  return (
    <Show when={visibleActions().length > 0}>
      <DropdownMenu>
        <DropdownMenuTrigger
          class={cn(
            "inline-flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white",
            props.class
          )}
          aria-label={props.ariaLabel ?? "Row actions"}
        >
          <MoreIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="right"
          class={cn("min-w-36", props.contentClass)}
        >
          <For each={visibleActions()}>
            {(action) => (
              <DropdownMenuItem
                href={action.href}
                disabled={action.disabled}
                variant={action.destructive ? "destructive" : "default"}
                onSelect={() => action.onClick?.()}
                class="text-xs"
              >
                <Show when={action.icon}>
                  <span class="shrink-0">{action.icon}</span>
                </Show>
                <span>{action.label}</span>
              </DropdownMenuItem>
            )}
          </For>
        </DropdownMenuContent>
      </DropdownMenu>
    </Show>
  )
}
