import { For, Show, createEffect, createSignal } from "solid-js"
import { useRouter, type AdminMessage, type MessageStatus } from "@repo/libs"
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
import { TrashIcon } from "../../components/Icons.tsx"
import {
  deleteAdminMessage,
  fetchAdminMessages,
  markAllMessagesRead,
  updateAdminMessageStatus,
} from "../../lib/api.ts"

const TABS: ("ALL" | MessageStatus)[] = ["ALL", "UNREAD", "READ", "ARCHIVED"]

function statusFromQuery(q: string | null): "ALL" | MessageStatus {
  return q === "UNREAD" || q === "READ" || q === "ARCHIVED" ? q : "ALL"
}

export function MessagesPage() {
  const router = useRouter()

  const [status, setStatus] = createSignal<"ALL" | MessageStatus>("ALL")
  const [items, setItems] = createSignal<AdminMessage[]>([])
  const [loading, setLoading] = createSignal(true)

  const load = (filter: "ALL" | MessageStatus) => {
    setLoading(true)
    fetchAdminMessages(filter)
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
          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleMarkAllRead()}
          >
            Mark all read
          </Button>
        }
      />

      <Tabs
        value={status()}
        onValueChange={(value) => setStatus(value as "ALL" | MessageStatus)}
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
                No messages in this view.
              </CardContent>
            </Card>
          }
        >
          <div class="space-y-4">
            <For each={items()}>
              {(msg) => (
                <Card
                  class={[
                    "ring-white/10",
                    msg.status === "UNREAD"
                      ? "border-indigo-500/40 bg-indigo-500/5"
                      : "border-white/10 bg-white/[0.03]",
                  ]}
                >
                  <CardContent class="p-5">
                    <div class="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="text-sm font-semibold text-white">
                            {msg.name}
                          </span>
                          <span class="text-xs text-slate-400">
                            &lt;{msg.email}&gt;
                          </span>
                          <Badge variant="outline" class="text-[10px]">
                            {msg.status}
                          </Badge>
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

                    <p class="mt-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-300">
                      {msg.body}
                    </p>

                    <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                      <Show
                        when={msg.status === "UNREAD"}
                        fallback={
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              void handleSetStatus(msg.id, "UNREAD")
                            }
                          >
                            Mark unread
                          </Button>
                        }
                      >
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleSetStatus(msg.id, "READ")}
                        >
                          Mark read
                        </Button>
                      </Show>

                      <Show
                        when={msg.status !== "ARCHIVED"}
                        fallback={
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              void handleSetStatus(msg.id, "UNREAD")
                            }
                          >
                            Restore
                          </Button>
                        }
                      >
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void handleSetStatus(msg.id, "ARCHIVED")
                          }
                        >
                          Archive
                        </Button>
                      </Show>

                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        class="ml-auto"
                        onClick={() => void handleDelete(msg.id)}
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
