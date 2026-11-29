import { cn } from "@repo/ui/lib/utils"
import { For, Show, type Accessor, type JSX } from "solid-js"
import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationItems,
  PaginationNext,
  PaginationPrevious,
} from "./pagination"
import { SelectInput } from "./select-input"
import { Skeleton } from "./skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table"

export type DataTableColumn<T> = {
  header: string | JSX.Element
  key?: keyof T & string
  cell?: (row: T, index: Accessor<number>) => JSX.Element
  skeleton?: () => JSX.Element
  skeletonClass?: string
  headClass?: string
  cellClass?: string
}

export type DataTablePagination = {
  page: number
  pageSize: number
  total: number
  totalPages: number
  pageSizeOptions?: number[]
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
}

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[]
  data: T[]
  isLoading?: boolean
  loading?: string | JSX.Element
  skeletonRows?: number
  emptyMessage?: string | JSX.Element
  pagination?: DataTablePagination
  class?: string
}

export function DataTable<T>(props: DataTableProps<T>) {
  const colSpan = () => props.columns.length || 1

  const renderEmpty = () => {
    const content = props.emptyMessage ?? "Tidak ada data ditemukan."
    if (typeof content === "string") {
      return (
        <div class="flex items-center justify-center text-sm text-muted-foreground">
          {content}
        </div>
      )
    }
    return <div class="flex items-center justify-center">{content}</div>
  }

  return (
    <div class={cn("rounded-md border bg-card shadow-xs", props.class)}>
      <Table>
        <TableHeader>
          <TableRow>
            <For each={props.columns}>
              {(col) => (
                <TableHead class={col.headClass}>{col.header}</TableHead>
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
                        <TableCell class={col.cellClass}>
                          {col.skeleton ? (
                            col.skeleton()
                          ) : (
                            <Skeleton
                              class={cn("h-4 w-24 rounded", col.skeletonClass)}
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
                <TableRow>
                  <TableCell colSpan={colSpan()} class="h-24 text-center">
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
                        <TableCell class={col.cellClass}>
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

      <Show when={props.pagination}>
        {(pagination) => (
          <div class="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t text-xs text-muted-foreground">
            <div class="flex items-center gap-2">
              <Show when={pagination().onPageSizeChange}>
                <span>Tampilkan</span>
                <SelectInput
                  value={String(pagination().pageSize)}
                  onValueChange={(value) => {
                    pagination().onPageSizeChange?.(Number(value) || 10)
                  }}
                  options={(pagination().pageSizeOptions ?? [10, 20, 50]).map(String)}
                  triggerClass="h-8 w-16 px-2 text-xs"
                />
                <span>dari {pagination().total} data</span>
              </Show>
              <Show when={!pagination().onPageSizeChange}>
                <span>Total {pagination().total} data</span>
              </Show>
            </div>

            <Pagination
              count={Math.max(1, pagination().totalPages)}
              page={pagination().page}
              onPageChange={pagination().onPageChange}
              itemComponent={(itemProps) => (
                <PaginationItem page={itemProps.page} class="size-8 text-xs">
                  {itemProps.page}
                </PaginationItem>
              )}
              ellipsisComponent={() => <PaginationEllipsis class="size-8" />}
            >
              <PaginationPrevious class="h-8 px-2.5 text-xs" />
              <PaginationItems />
              <PaginationNext class="h-8 px-2.5 text-xs" />
            </Pagination>
          </div>
        )}
      </Show>
    </div>
  )
}
