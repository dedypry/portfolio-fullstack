import { For, Show, createEffect, createSignal } from "solid-js"
import { useRouter, type AdminComment, type CommentStatus } from "@repo/libs"
import {
  Badge,
  Button,
  Card,
  CardContent,
  Skeleton,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@repo/ui"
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

function statusFromQuery(q: string | null): "ALL" | CommentStatus {
  return q === "PENDING" || q === "APPROVED" || q === "REJECTED" || q === "SPAM"
    ? q
    : "ALL"
}

export function CommentsPage() {
  const router = useRouter()

  const [status, setStatus] = createSignal<"ALL" | CommentStatus>("ALL")
  const [items, setItems] = createSignal<AdminComment[]>([])
  const [loading, setLoading] = createSignal(true)

  const load = (filter: "ALL" | CommentStatus) => {
    setLoading(true)
    fetchAdminComments(filter)
      .then((res) => setItems(res))
      .finally(() => setLoading(false))
  }

  createEffect(
    () => router.searchParams().get("status"),
    (q) => {
      setStatus(statusFromQuery(q))
    }
  )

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

      <Tabs
        value={status()}
        onValueChange={(value) => setStatus(value as "ALL" | CommentStatus)}
      >
        <TabsList class="mb-6 flex-wrap">
          <For each={TABS}>
            {(tab) => <TabsTrigger value={tab}>{tab}</TabsTrigger>}
          </For>
        </TabsList>
      </Tabs>

      <Show
        when={!loading()}
        fallback={
          <Card class="border-white/10 bg-white/[0.03] ring-white/10">
            <CardContent class="space-y-3 p-6">
              <Skeleton class="h-28 w-full rounded-xl" />
              <Skeleton class="h-28 w-full rounded-xl" />
            </CardContent>
          </Card>
        }
      >
        <Show
          when={items().length > 0}
          fallback={
            <Card class="border-dashed border-white/10 bg-transparent ring-white/10">
              <CardContent class="p-12 text-center text-sm text-slate-500">
                No comments match this filter.
              </CardContent>
            </Card>
          }
        >
          <div class="space-y-4">
            <For each={items()}>
              {(c) => (
                <Card class="border-white/10 bg-white/[0.03] ring-white/10">
                  <CardContent class="p-5">
                    <div class="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="text-sm font-semibold text-white">
                            {c.authorName}
                          </span>
                          <span class="text-xs text-slate-400">
                            &lt;{c.authorEmail}&gt;
                          </span>
                          <Badge variant="outline" class="text-[10px]">
                            {c.status}
                          </Badge>
                          <Show when={c.isAiReply}>
                            <Badge class="gap-1 border-cyan-400/30 bg-cyan-500/10 text-[10px] text-cyan-300">
                              <SparklesIcon size={10} />
                              AI Reply
                            </Badge>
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

                    <p class="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-300">
                      {c.body}
                    </p>

                    <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void setCommentStatus(c.id, "APPROVED")}
                      >
                        Approve
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void setCommentStatus(c.id, "REJECTED")}
                      >
                        Reject
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void setCommentStatus(c.id, "SPAM")}
                      >
                        Mark spam
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        class="ml-auto"
                        onClick={() => void handleDelete(c.id)}
                      >
                        <TrashIcon size={13} />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </For>
          </div>
        </Show>
      </Show>
    </>
  )
}
