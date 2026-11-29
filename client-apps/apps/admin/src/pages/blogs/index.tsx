import { createSignal, onSettled } from "solid-js"
import { type AdminBlog } from "@repo/libs"
import { Badge, DataTable, TableActions, type DataTableColumn } from "@repo/ui"
import { LinkButton } from "../../components/AdminUi.tsx"
import { PageHeader } from "../../components/FormPrimitives.tsx"
import { PlusIcon, TrashIcon } from "../../components/Icons.tsx"
import { deleteAdminBlog, fetchAdminBlogs } from "../../lib/api.ts"

export function BlogsListPage() {
  const [items, setItems] = createSignal<AdminBlog[]>([])
  const [loading, setLoading] = createSignal(true)

  const load = () => {
    setLoading(true)
    fetchAdminBlogs()
      .then((res) => setItems(res))
      .finally(() => setLoading(false))
  }

  onSettled(() => {
    load()
  })

  const handleDelete = async (id: string, slug: string) => {
    if (!confirm(`Delete blog "${slug}"?`)) return
    await deleteAdminBlog(id)
    load()
  }

  const columns: DataTableColumn<AdminBlog>[] = [
    {
      header: "Title",
      cell: (post) => (
        <>
          <div class="font-semibold text-white">{post.translations.en.title}</div>
          <div class="mt-0.5 font-mono text-xs text-slate-400">/{post.slug}</div>
        </>
      ),
    },
    {
      header: "Status",
      cell: (post) => (
        <Badge
          class={
            post.status === "PUBLISHED"
              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
              : post.status === "DRAFT"
                ? "border-amber-500/30 bg-amber-500/15 text-amber-300"
                : "border-slate-500/30 bg-slate-500/20 text-slate-300"
          }
        >
          {post.status}
        </Badge>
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
            { label: "Edit", href: `/blogs/${post.id}/edit` },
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
    </>
  )
}