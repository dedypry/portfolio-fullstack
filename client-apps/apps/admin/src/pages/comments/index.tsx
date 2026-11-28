import { For, Show, createEffect, createSignal } from "solid-js"
import { useRouter, type AdminComment, type CommentStatus } from "@repo/libs"
import { PageHeader } from "../../components/FormPrimitives.tsx"
import { SparklesIcon, TrashIcon } from "../../components/Icons.tsx"
import {
  deleteAdminComment,
  fetchAdminComments,
  updateAdminCommentStatus,
} from "../../lib/api.ts"

const TABS: ("ALL" | CommentStatus)[] = [
  "ALL",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SPAM",
]

export function CommentsPage() {
  const router = useRouter()
  const initialStatus = (): "ALL" | CommentStatus => {
    const q = router.searchParams().get("status")
    return q === "PENDING" || q === "APPROVED" || q === "REJECTED" || q === "SPAM"
      ? q
      : "ALL"
  }

  const [status, setStatus] = createSignal<"ALL" | CommentStatus>(initialStatus())
  const [items, setItems] = createSignal<AdminComment[]>([])
  const [loading, setLoading] = createSignal(true)

  const load = (filter: "ALL" | CommentStatus) => {
    setLoading(true)
    fetchAdminComments(filter)
      .then((res) => setItems(res))
      .finally(() => setLoading(false))
  }

  createEffect(
    () => status(),
    (s) => {
      load(s)
    }
  )

  const setCommentStatus = async (id: string, next: CommentStatus) => {
    await updateAdminCommentStatus(id, next)
    load(status())
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this comment and its replies permanently?")) return
    await deleteAdminComment(id)
    load(status())
  }

  return (
    <>
      <PageHeader
        title="Comments"
        subtitle="Moderate visitor comments and review AI replies."
      />

      <div class="mb-6 flex flex-wrap gap-2">
        <For each={TABS}>
          {(tab) => (
            <button
              type="button"
              onClick={() => setStatus(tab)}
              class={[
                "rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition",
                status() === tab
                  ? "border-indigo-500 bg-indigo-500 text-white"
                  : "border-white/10 bg-white/5 text-slate-400 hover:text-white",
              ]}
            >
              {tab}
            </button>
          )}
        </For>
      </div>

      <Show
        when={!loading()}
        fallback={
          <div class="h-48 animate-pulse rounded-2xl border border-white/10 bg-white/5" />
        }
      >
        <Show
          when={items().length > 0}
          fallback={
            <div class="rounded-2xl border border-dashed border-white/10 p-12 text-center text-sm text-slate-500">
              No comments match this filter.
            </div>
          }
        >
          <div class="space-y-4">
            <For each={items()}>
              {(c) => (
                <article class="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <div class="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="text-sm font-semibold text-white">
                          {c.authorName}
                        </span>
                        <span class="text-xs text-slate-400">
                          &lt;{c.authorEmail}&gt;
                        </span>
                        <span class="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                          {c.status}
                        </span>
                        <Show when={c.isAiReply}>
                          <span class="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                            <SparklesIcon size={10} />
                            AI Reply
                          </span>
                        </Show>
                      </div>
                      <div class="mt-1 text-xs text-indigo-300">
                        On: {c.blogTitle} (/blog/{c.blogSlug})
                      </div>
                    </div>

                    <div class="text-xs text-slate-500">
                      {new Date(c.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <p class="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                    {c.body}
                  </p>

                  <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => void setCommentStatus(c.id, "APPROVED")}
                      class="admin-btn-secondary py-1.5 text-xs"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => void setCommentStatus(c.id, "REJECTED")}
                      class="admin-btn-secondary py-1.5 text-xs"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => void setCommentStatus(c.id, "SPAM")}
                      class="admin-btn-secondary py-1.5 text-xs"
                    >
                      Mark spam
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(c.id)}
                      class="admin-btn-danger ml-auto"
                    >
                      <TrashIcon size={13} />
                      Delete
                    </button>
                  </div>
                </article>
              )}
            </For>
          </div>
        </Show>
      </Show>
    </>
  )
}
