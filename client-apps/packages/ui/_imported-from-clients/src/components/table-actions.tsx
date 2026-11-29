import { A } from "@solidjs/router"
import { MoreVertical } from "lucide-solid"
import { For, Show, type JSX } from "solid-js"

import { cn } from "@repo/ui/lib/utils"
import { Button } from "./button.tsx"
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

export function TableActions(props: TableActionsProps) {
  const visibleActions = () => props.actions.filter((action) => !action.hidden)

  return (
    <Show when={visibleActions().length > 0}>
      <DropdownMenu placement="bottom-end">
        <DropdownMenuTrigger
          as={Button}
          variant="ghost"
          size="icon"
          class={cn("size-8", props.class)}
          aria-label={props.ariaLabel ?? "Aksi"}
        >
          <MoreVertical class="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent class={cn("min-w-36", props.contentClass)}>
          <For each={visibleActions()}>
            {(action) => (
              <Show
                when={action.href}
                fallback={
                  <DropdownMenuItem
                    disabled={action.disabled}
                    onSelect={() => action.onClick?.()}
                    class={cn(
                      "cursor-pointer text-xs",
                      action.destructive &&
                        "text-destructive focus:bg-destructive/10 focus:text-destructive",
                    )}
                  >
                    <Show when={action.icon}>
                      <span class="shrink-0">{action.icon}</span>
                    </Show>
                    <span>{action.label}</span>
                  </DropdownMenuItem>
                }
              >
                {(href) => (
                  <DropdownMenuItem
                    as={A}
                    href={href()}
                    disabled={action.disabled}
                    class={cn(
                      "cursor-pointer text-xs",
                      action.destructive &&
                        "text-destructive focus:bg-destructive/10 focus:text-destructive",
                    )}
                  >
                    <Show when={action.icon}>
                      <span class="shrink-0">{action.icon}</span>
                    </Show>
                    <span>{action.label}</span>
                  </DropdownMenuItem>
                )}
              </Show>
            )}
          </For>
        </DropdownMenuContent>
      </DropdownMenu>
    </Show>
  )
}
