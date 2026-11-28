import { For, Show, createEffect, createSignal } from "solid-js"
import { useRouter, type AdminMessage, type MessageStatus } from "@repo/libs"
import { PageHeader } from "../../components/FormPrimitives.tsx"
import { TrashIcon } from "../../components/Icons.tsx"
import {
  deleteAdminMessage,
  fetchAdminMessages,
  markAllMessagesRead,
  updateAdminMessageStatus,
} from "../../lib/api.ts"

const TABS: ("ALL" | MessageStatus)[] = ["ALL", "UNREAD", "READ", "ARCHIVED"]

export function MessagesPage() {
  const router = useRouter()
  const initialStatus = (): "ALL" | MessageStatus => {
    const q = router.searchParams().get("status")
    return q === "UNREAD" || q === "READ" || q === "ARCHIVED" ? q : "ALL"
  }

  const [status, setStatus] = createSignal<"ALL" | MessageStatus>(initialStatus())
  const [items, setItems] = createSignal<AdminMessage[]>([])
  const [loading, setLoading] = createSignal(true)

  const load = (filter: "ALL" | MessageStatus) => {
    setLoading(true)
    fetchAdminMessages(filter)
      .then((res) => setItems(res))
      .finally(() => setLoading(false))
  }

  createEffect(
    () => status(),
    (s) => {
      load(s)
    }
  )

  const handleSetStatus = async (id: string, next: MessageStatus) => {
    await updateAdminMessageStatus(id, next)
    load(status())
  }

  const handleMarkAllRead = async () => {
    await markAllMessagesRead()
    load(status())
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this message permanently?")) return
    await deleteAdminMessage(id)
    load(status())
  }

  return (
    <>
      <PageHeader
        title="Inbox"
        subtitle="Direct contact messages sent by visitors."
        actions={
          <button
            type="button"
            onClick={() => void handleMarkAllRead()}
            class="admin-btn-secondary"
          >
            Mark all read
          </button>
        }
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
              No messages in this view.
            </div>
          }
        >
          <div class="space-y-4">
            <For each={items()}>
              {(msg) => (
                <article
                  class={[
                    "rounded-2xl border p-5 transition",
                    msg.status === "UNREAD"
                      ? "border-indigo-500/40 bg-indigo-500/5"
                      : "border-white/10 bg-white/[0.03]",
                  ]}
                >
                  <div class="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="text-sm font-semibold text-white">
                          {msg.name}
                        </span>
                        <span class="text-xs text-slate-400">
                          &lt;{msg.email}&gt;
                        </span>
                        <span class="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                          {msg.status}
                        </span>
                      </div>
                      <Show when={msg.subject}>
                        {(subj) => (
                          <div class="mt-1 text-sm font-medium text-indigo-300">
                            {subj()}
                          </div>
                        )}
                      </Show>
                    </div>

                    <div class="text-xs text-slate-500">
                      {new Date(msg.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <p class="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                    {msg.body}
                  </p>

                  <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                    <Show
                      when={msg.status === "UNREAD"}
                      fallback={
                        <button
                          type="button"
                          onClick={() => void handleSetStatus(msg.id, "UNREAD")}
                          class="admin-btn-secondary py-1.5 text-xs"
                        >
                          Mark unread
                        </button>
                      }
                    >
                      <button
                        type="button"
                        onClick={() => void handleSetStatus(msg.id, "READ")}
                        class="admin-btn-secondary py-1.5 text-xs"
                      >
                        Mark read
                      </button>
                    </Show>

                    <Show
                      when={msg.status !== "ARCHIVED"}
                      fallback={
                        <button
                          type="button"
                          onClick={() => void handleSetStatus(msg.id, "UNREAD")}
                          class="admin-btn-secondary py-1.5 text-xs"
                        >
                          Restore
                        </button>
                      }
                    >
                      <button
                        type="button"
                        onClick={() => void handleSetStatus(msg.id, "ARCHIVED")}
                        class="admin-btn-secondary py-1.5 text-xs"
                      >
                        Archive
                      </button>
                    </Show>

                    <button
                      type="button"
                      onClick={() => void handleDelete(msg.id)}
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
