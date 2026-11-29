import { Show, createEffect, createMemo, createSignal } from "solid-js"
import { type AdminBlog, type BlogStatus } from "@repo/libs"
import {
  DataTable,
  Pagination,
  PaginationMeta,
  SelectInput,
  TableActions,
  type DataTableColumn,
} from "@repo/ui"
import { LinkButton } from "../../components/AdminUi.tsx"
import { PageHeader } from "../../components/FormPrimitives.tsx"
import { PencilIcon, PlusIcon, TrashIcon } from "../../components/Icons.tsx"
import {
  deleteAdminBlog,
  fetchAdminBlogs,
  patchAdminBlogStatus,
} from "../../lib/api.ts"

const STATUS_OPTIONS: BlogStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"]
const PAGE_SIZE_OPTIONS = ["10", "20", "50"]

export function BlogsListPage() {
  const [items, setItems] = createSignal<AdminBlog[]>([])
  const [loading, setLoading] = createSignal(true)
  const [page, setPage] = createSignal(1)
  const [pageSize, setPageSize] = createSignal(10)
  const [total, setTotal] = createSignal(0)
  const [totalPages, setTotalPages] = createSignal(1)
  const [statusBusyId, setStatusBusyId] = createSignal<string | null>(null)

  const load = (p = page(), size = pageSize()) => {
    setLoading(true)
    fetchAdminBlogs({ page: p, pageSize: size })
      .then((res) => {
        setItems(res.items)
        setTotal(res.total)
        setTotalPages(res.totalPages)
        if (res.page !== p) setPage(res.page)
      })
      .finally(() => setLoading(false))
  }

  createEffect(
    () => [page(), pageSize()] as const,
    ([p, size]) => {
      load(p, size)
    }
  )

  const pageCount = createMemo(() => Math.max(1, totalPages()))

  const handleDelete = async (id: string, slug: string) => {
    if (!confirm(`Delete blog "${slug}"?`)) return
    await deleteAdminBlog(id)
    if (items().length === 1 && page() > 1) {
      setPage(page() - 1)
    } else {
      load()
    }
  }

  const handleStatusChange = async (post: AdminBlog, next: string) => {
    const status = next as BlogStatus
    if (status === post.status) return
    setStatusBusyId(post.id)
    try {
      await patchAdminBlogStatus(post.id, status)
      setItems((prev) =>
        prev.map((row) => (row.id === post.id ? { ...row, status } : row))
      )
    } finally {
      setStatusBusyId(null)
    }
  }

  const columns: DataTableColumn<AdminBlog>[] = [
    {
      header: "Title",
      cell: (post) => (
        <>
          <div class="font-semibold text-white">
            {post.translations.en.title}
          </div>
          <div class="mt-0.5 font-mono text-xs text-slate-400">
            /{post.slug}
          </div>
        </>
      ),
    },
    {
      header: "Category",
      cell: (post) => (
        <span class="text-sm text-slate-300">{post.categoryName ?? "—"}</span>
      ),
    },
    {
      header: "Status",
      cell: (post) => (
        <SelectInput
          class="min-w-[9.5rem]"
          triggerClass="h-9 text-xs"
          options={STATUS_OPTIONS}
          value={post.status}
          disabled={statusBusyId() === post.id}
          onValueChange={(val) => void handleStatusChange(post, val)}
        />
      ),
    },
    {
      header: "Engagement",
      cell: (post) => (
        <span class="text-xs text-slate-400">
          {post.viewCount} views · {post.favoriteCount} likes ·{" "}
          {post.commentCount ?? 0} comments
        </span>
      ),
    },
    {
      header: "Actions",
      headClass: "text-right",
      cellClass: "text-right",
      cell: (post) => (
        <TableActions
          actions={[
            {
              label: "Edit",
              href: `/blogs/${post.id}/edit`,
              icon: <PencilIcon size={13} />,
            },
            {
              label: "Delete",
              destructive: true,
              icon: <TrashIcon size={13} />,
              onClick: () => void handleDelete(post.id, post.slug),
            },
          ]}
        />
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Blog posts"
        subtitle="Write, translate, and publish bilingual articles."
        actions={
          <LinkButton href="/blogs/new" variant="gradient" size="lg">
            <PlusIcon size={15} />
            New post
          </LinkButton>
        }
      />

      <DataTable
        columns={columns}
        data={items()}
        isLoading={loading()}
        emptyMessage="No blog posts yet."
        class="shadow-none"
      />

      <Show when={!loading() && total() > 0}>
        <div class="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-wrap items-center gap-3">
            <PaginationMeta
              page={page()}
              pageCount={pageCount()}
              totalItems={total()}
            />
            <SelectInput
              label="Rows per page"
              class="w-[5.5rem]"
              triggerClass="h-9 text-xs"
              options={PAGE_SIZE_OPTIONS}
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
    </>
  )
}
