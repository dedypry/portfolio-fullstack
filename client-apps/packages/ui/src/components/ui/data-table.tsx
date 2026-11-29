import type { JSX } from "@solidjs/web"
import { For, Show, type Accessor } from "solid-js"
import { cn } from "../../lib/utils.ts"
import { Skeleton } from "./skeleton.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table.tsx"

export type DataTableColumn<T> = {
  header: string | JSX.Element
  key?: keyof T & string
  cell?: (row: T, index: Accessor<number>) => JSX.Element
  skeleton?: () => JSX.Element
  skeletonClass?: string
  headClass?: string
  cellClass?: string
}

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[]
  data: T[]
  isLoading?: boolean
  skeletonRows?: number
  emptyMessage?: string | JSX.Element
  class?: string
}

/** Adapted from POS `clients` packages/ui — server-paged lists can extend later. */
export function DataTable<T>(props: DataTableProps<T>) {
  const colSpan = () => props.columns.length || 1

  const renderEmpty = () => {
    const content = props.emptyMessage ?? "No rows found."
    if (typeof content === "string") {
      return (
        <div class="flex items-center justify-center text-sm text-slate-400">
          {content}
        </div>
      )
    }
    return <div class="flex items-center justify-center">{content}</div>
  }

  return (
    <div
      class={cn(
        "overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]",
        props.class
      )}
    >
      <Table>
        <TableHeader>
          <TableRow class="border-white/10 bg-white/[0.02] hover:bg-white/[0.02]">
            <For each={props.columns}>
              {(col) => (
                <TableHead class={cn("px-5 py-3.5", col.headClass)}>
                  {col.header}
                </TableHead>
              )}
            </For>
          </TableRow>
        </TableHeader>
        <TableBody>
          <Show
            when={!props.isLoading}
            fallback={
              <For each={Array.from({ length: props.skeletonRows ?? 5 })}>
                {() => (
                  <TableRow>
                    <For each={props.columns}>
                      {(col) => (
                        <TableCell class={cn("px-5 py-4", col.cellClass)}>
                          {col.skeleton ? (
                            col.skeleton()
                          ) : (
                            <Skeleton
                              class={cn("h-4 w-24 rounded-md", col.skeletonClass)}
                            />
                          )}
                        </TableCell>
                      )}
                    </For>
                  </TableRow>
                )}
              </For>
            }
          >
            <Show
              when={props.data.length > 0}
              fallback={
                <TableRow class="hover:bg-transparent">
                  <TableCell colspan={colSpan()} class="h-24 px-5 text-center">
                    {renderEmpty()}
                  </TableCell>
                </TableRow>
              }
            >
              <For each={props.data}>
                {(row, index) => (
                  <TableRow>
                    <For each={props.columns}>
                      {(col) => (
                        <TableCell class={cn("px-5 py-4", col.cellClass)}>
                          {col.cell
                            ? col.cell(row, index)
                            : col.key
                              ? String(row[col.key] ?? "")
                              : null}
                        </TableCell>
                      )}
                    </For>
                  </TableRow>
                )}
              </For>
            </Show>
          </Show>
        </TableBody>
      </Table>
    </div>
  )
}