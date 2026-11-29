import { For, Show, createEffect, createSignal } from "solid-js"
import { useRouter, type NewsletterSubscriberStatus } from "@repo/libs"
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
  deleteAdminNewsletterSubscriber,
  fetchAdminNewsletterSubscribers,
} from "../../lib/api.ts"

const TABS: ("ALL" | NewsletterSubscriberStatus)[] = [
  "ALL",
  "ACTIVE",
  "UNSUBSCRIBED",
]

function statusFromQuery(q: string | null): "ALL" | NewsletterSubscriberStatus {
  return q === "ACTIVE" || q === "UNSUBSCRIBED" ? q : "ALL"
}

export function NewsletterPage() {
  const router = useRouter()
  const [status, setStatus] = createSignal<"ALL" | NewsletterSubscriberStatus>(
    "ALL"
  )
  const [items, setItems] = createSignal<
    Awaited<ReturnType<typeof fetchAdminNewsletterSubscribers>>
  >([])
  const [loading, setLoading] = createSignal(true)

  const load = (filter: "ALL" | NewsletterSubscriberStatus) => {
    setLoading(true)
    fetchAdminNewsletterSubscribers(filter)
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

  const handleDelete = async (id: string, email: string) => {
    if (!confirm(`Remove subscriber ${email}?`)) return
    await deleteAdminNewsletterSubscriber(id)
    load(status())
  }

  const formatWhen = (iso: string) =>
    new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso))

  return (
    <>
      <PageHeader
        title="Newsletter"
        subtitle="Email subscribers from the site footer."
      />

      <Tabs
        value={status()}
        onValueChange={(value) =>
          setStatus(value as "ALL" | NewsletterSubscriberStatus)
        }
      >
        <TabsList class="mb-6 flex-wrap">
          <For each={TABS}>
            {(tab) => (
              <TabsTrigger value={tab}>
                {tab === "ALL" ? "All" : tab}
              </TabsTrigger>
            )}
          </For>
        </TabsList>
      </Tabs>

      <Show
        when={!loading()}
        fallback={
          <div class="mt-6 space-y-3">
            <Skeleton class="h-20 w-full rounded-xl" />
            <Skeleton class="h-20 w-full rounded-xl" />
          </div>
        }
      >
        <Show
          when={items().length > 0}
          fallback={
            <Card class="mt-6 border-white/10 bg-white/[0.03]">
              <CardContent class="py-12 text-center text-sm text-slate-400">
                No subscribers in this view yet.
              </CardContent>
            </Card>
          }
        >
          <ul class="mt-6 space-y-3">
            <For each={items()}>
              {(row) => (
                <li>
                  <Card class="border-white/10 bg-white/[0.03]">
                    <CardContent class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div class="min-w-0">
                        <p class="truncate font-medium text-white">{row.email}</p>
                        <p class="mt-1 text-xs text-slate-400">
                          Subscribed {formatWhen(row.subscribedAt)}
                          <Show when={row.locale}>
                            {(lang) => <> · {lang().toUpperCase()}</>}
                          </Show>
                        </p>
                      </div>
                      <div class="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            row.status === "ACTIVE" ? "success" : "secondary"
                          }
                        >
                          {row.status}
                        </Badge>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          class="text-slate-400 hover:text-rose-300"
                          onClick={() => void handleDelete(row.id, row.email)}
                          aria-label={`Remove ${row.email}`}
                        >
                          <TrashIcon size={16} />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </Show>
    </>
  )
}