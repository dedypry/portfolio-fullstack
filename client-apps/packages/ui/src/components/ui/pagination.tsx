import type { JSX } from "@solidjs/web"
import { For, Show, createMemo } from "solid-js"
import { cn } from "../../lib/utils.ts"
import { Button } from "./button.tsx"

export type PaginationProps = {
  /** 1-based current page */
  page: number
  /** Total pages (min 1) */
  pageCount: number
  onPageChange: (page: number) => void
  class?: string
  /** Pages shown on each side of current page */
  siblingCount?: number
  showEdges?: boolean
  previousLabel?: string
  nextLabel?: string
  ariaLabel?: string
}

function pageRange(
  current: number,
  total: number,
  siblings: number,
  showEdges: boolean
): (number | "ellipsis")[] {
  const safeTotal = Math.max(1, total)
  const cur = Math.min(Math.max(1, current), safeTotal)

  if (safeTotal <= 1) return [1]

  const start = Math.max(1, cur - siblings)
  const end = Math.min(safeTotal, cur + siblings)
  const items: (number | "ellipsis")[] = []

  const pushWithEllipsis = (from: number, to: number) => {
    for (let p = from; p <= to; p += 1) {
      if (p < 1 || p > safeTotal) continue
      items.push(p)
    }
  }

  if (!showEdges || start <= 2) {
    pushWithEllipsis(1, end)
  } else {
    items.push(1)
    if (start > 2) items.push("ellipsis")
    pushWithEllipsis(start, end)
  }

  if (showEdges && end < safeTotal) {
    if (end < safeTotal - 1) items.push("ellipsis")
    if (!items.includes(safeTotal)) items.push(safeTotal)
  }

  return items
}

/** Controlled pagination bar (ported from POS clients, ui-sdk stack). */
export function Pagination(props: PaginationProps) {
  const siblings = () => props.siblingCount ?? 1
  const showEdges = () => props.showEdges ?? true
  const total = () => Math.max(1, props.pageCount)
  const current = () => Math.min(Math.max(1, props.page), total())
  const pages = createMemo(() =>
    pageRange(current(), total(), siblings(), showEdges())
  )

  const go = (page: number) => {
    const next = Math.min(Math.max(1, page), total())
    if (next !== current()) props.onPageChange(next)
  }

  return (
    <nav
      role="navigation"
      aria-label={props.ariaLabel ?? "Pagination"}
      class={cn(
        "flex flex-wrap items-center justify-center gap-1",
        props.class
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={current() <= 1}
        onClick={() => go(current() - 1)}
        aria-label={props.previousLabel ?? "Previous page"}
      >
        {props.previousLabel ?? "Previous"}
      </Button>

      <For each={pages()}>
        {(item) =>
          item === "ellipsis" ? (
            <span
              class="inline-flex size-8 items-center justify-center text-xs text-muted-foreground"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <Button
              type="button"
              variant={item === current() ? "secondary" : "ghost"}
              size="icon-sm"
              aria-current={item === current() ? "page" : undefined}
              onClick={() => go(item)}
            >
              {item}
            </Button>
          )
        }
      </For>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={current() >= total()}
        onClick={() => go(current() + 1)}
        aria-label={props.nextLabel ?? "Next page"}
      >
        {props.nextLabel ?? "Next"}
      </Button>
    </nav>
  )
}

export type PaginationMetaProps = {
  page: number
  pageCount: number
  totalItems?: number
  class?: string
}

export function PaginationMeta(props: PaginationMetaProps): JSX.Element {
  const total = () => Math.max(1, props.pageCount)
  return (
    <p class={cn("text-xs text-muted-foreground", props.class)}>
      Page {props.page} of {total()}
      <Show when={props.totalItems !== undefined}>
        {" "}
        · {props.totalItems} items
      </Show>
    </p>
  )
}
