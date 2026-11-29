import type { JSX } from "@solidjs/web"
import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  type Accessor,
} from "solid-js"
import { cn } from "../../lib/utils.ts"
import { Pagination, PaginationMeta } from "./pagination.tsx"
import { SelectInput } from "./select-input.tsx"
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
  /** Client-side pagination over `data` */
  paginate?: boolean
  defaultPageSize?: number
  pageSizeOptions?: number[]
}

/** Adapted from POS `clients` packages/ui — server-paged lists can extend later. */
export function DataTable<T>(props: DataTableProps<T>) {
  const colSpan = () => props.columns.length || 1

  const pageSizeOptions = () =>
    (props.pageSizeOptions ?? [10, 20, 50]).map(String)

  const [page, setPage] = createSignal(1)
  const [pageSize, setPageSize] = createSignal(props.defaultPageSize ?? 10)

  const totalItems = () => props.data.length

  const pageCount = createMemo(() =>
    Math.max(1, Math.ceil(totalItems() / pageSize()))
  )

  const displayData = createMemo(() => {
    if (!props.paginate) return props.data
    const start = (page() - 1) * pageSize()
    return props.data.slice(start, start + pageSize())
  })

  createEffect(
    () => {
      if (!props.paginate) return undefined
      const total = totalItems()
      const size = pageSize()
      const current = page()
      const max = Math.max(1, Math.ceil(total / size))
      return { max, current }
    },
    (state) => {
      if (!state) return
      if (state.current > state.max) setPage(state.max)
    }
  )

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

  const showPaginationFooter = () =>
    props.paginate && !props.isLoading && totalItems() > 0

  return (
    <div class={cn("flex flex-col gap-0", props.class)}>
      <div
        class={cn(
          "overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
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
                                class={cn(
                                  "h-4 w-24 rounded-md",
                                  col.skeletonClass
                                )}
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
                when={displayData().length > 0}
                fallback={
                  <TableRow class="hover:bg-transparent">
                    <TableCell
                      colspan={colSpan()}
                      class="h-24 px-5 text-center"
                    >
                      {renderEmpty()}
                    </TableCell>
                  </TableRow>
                }
              >
                <For each={displayData()}>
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

      <Show when={showPaginationFooter()}>
        <div class="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-wrap items-center gap-3">
            <PaginationMeta
              page={page()}
              pageCount={pageCount()}
              totalItems={totalItems()}
            />
            <SelectInput
              label="Rows per page"
              class="w-[5.5rem]"
              triggerClass="h-9 text-xs"
              options={pageSizeOptions()}
              value={String(pageSize())}
              onValueChange={(val) => {
                setPageSize(Number(val) || 10)
                setPage(1)
              }}
            />
          </div>
          <Pagination
            page={page()}
            pageCount={pageCount()}
            onPageChange={setPage}
            class="justify-start sm:justify-end"
          />
        </div>
      </Show>
    </div>
  )
}
