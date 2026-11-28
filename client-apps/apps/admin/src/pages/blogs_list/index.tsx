import { For, Show, createSignal, onSettled } from "solid-js"
import { Link, type AdminBlog } from "@repo/libs"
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

  return (
    <>
      <PageHeader
        title="Blog posts"
        subtitle="Write, translate, and publish bilingual articles."
        actions={
          <Link href="/blogs/new" class="admin-btn-primary">
            <PlusIcon size={15} />
            New post
          </Link>
        }
      />

      <Show
        when={!loading()}
        fallback={
          <div class="h-48 animate-pulse rounded-2xl border border-white/10 bg-white/5" />
        }
      >
        <div class="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-white/10 bg-white/[0.02] text-xs text-slate-400 uppercase">
              <tr>
                <th class="px-5 py-3.5">Title</th>
                <th class="px-5 py-3.5">Status</th>
                <th class="px-5 py-3.5">Engagement</th>
                <th class="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10">
              <For each={items()}>
                {(post) => (
                  <tr class="hover:bg-white/[0.02]">
                    <td class="px-5 py-4">
                      <div class="font-semibold text-white">
                        {post.translations.en.title}
                      </div>
                      <div class="mt-0.5 font-mono text-xs text-slate-400">
                        /{post.slug}
                      </div>
                    </td>
                    <td class="px-5 py-4">
                      <span
                        class={[
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          post.status === "PUBLISHED"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : post.status === "DRAFT"
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-slate-500/20 text-slate-300",
                        ]}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td class="px-5 py-4 text-xs text-slate-400">
                      {post.viewCount} views · {post.favoriteCount} likes ·{" "}
                      {post.commentCount ?? 0} comments
                    </td>
                    <td class="px-5 py-4 text-right">
                      <div class="inline-flex items-center gap-2">
                        <Link
                          href={`/blogs/${post.id}/edit`}
                          class="admin-btn-secondary py-1.5 text-xs"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleDelete(post.id, post.slug)}
                          class="admin-btn-danger"
                        >
                          <TrashIcon size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      </Show>
    </>
  )
}
