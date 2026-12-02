import { For, Show, createEffect, createMemo, createSignal, onCleanup } from "solid-js"
import type { Language } from "@repo/libs/api"
import { onValue, push, ref, rtdb } from "../../../../lib/firebase.ts"
import { FIREBASE_DB_URL } from "../../../../lib/firebaseService.ts"

export interface LiveChatMessage {
  id: string
  senderId: string
  senderName: string
  body: string
  createdAt: number
}

interface RawLiveChatMessage {
  senderId?: string
  senderName?: string
  body?: string
  createdAt?: number
}

interface LiveChatGroup {
  id: string
  senderId: string
  senderName: string
  timeLabel: string
  messages: LiveChatMessage[]
}

export interface Chess3dLiveChatPanelProps {
  open: boolean
  onClose: () => void
  locale: Language
  channelPath: string
  channelLabel: string
  myPlayerId: string
  myPlayerName: string
  onUnreadCountChange?: (count: number) => void
}

const QUICK_REACTIONS = ["👋", "🔥", "👏", "😅", "♟️", "GG!"] as const

function formatChatTime(ts: number): string {
  try {
    const d = new Date(ts)
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
  } catch {
    return ""
  }
}

export function Chess3dLiveChatPanel(props: Chess3dLiveChatPanelProps) {
  const [messages, setMessages] = createSignal<LiveChatMessage[]>([])
  const [draft, setDraft] = createSignal("")
  const [sending, setSending] = createSignal(false)
  const [animPhase, setAnimPhase] = createSignal<"hidden" | "open" | "closing">(
    props.open ? "open" : "hidden",
  )

  let listContainerRef: HTMLDivElement | undefined
  let inputRef: HTMLInputElement | undefined
  let closeTimer: ReturnType<typeof setTimeout> | null = null
  let lastSeenCount = 0
  let hasInitializedStream = false

  const scrollToBottom = (smooth = true) => {
    if (!listContainerRef) return
    requestAnimationFrame(() => {
      if (!listContainerRef) return
      listContainerRef.scrollTo({
        top: listContainerRef.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      })
    })
  }

  // Handle macOS Genie open / close animation phase
  createEffect(
    () => props.open,
    (isOpen) => {
      if (closeTimer) {
        clearTimeout(closeTimer)
        closeTimer = null
      }
      if (isOpen) {
        setAnimPhase("open")
        lastSeenCount = messages().length
        props.onUnreadCountChange?.(0)
        scrollToBottom(false)
        setTimeout(() => inputRef?.focus(), 220)
      } else if (animPhase() !== "hidden") {
        setAnimPhase("closing")
        closeTimer = setTimeout(() => {
          setAnimPhase("hidden")
        }, 430)
      }
    },
  )

  // Subscribe to Firebase Realtime Database chat channel
  createEffect(
    () => props.channelPath,
    (path) => {
      if (!path) return
      hasInitializedStream = false
      lastSeenCount = 0
      props.onUnreadCountChange?.(0)

      const chatRef = ref(rtdb, path)
      const unsubscribe = onValue(chatRef, (snapshot) => {
        const raw = snapshot.val() as Record<string, RawLiveChatMessage> | null
        if (!raw) {
          setMessages([])
          hasInitializedStream = true
          return
        }

        const list: LiveChatMessage[] = Object.entries(raw)
          .map(([id, val]) => ({
            id,
            senderId: val.senderId || "",
            senderName: val.senderName || "Player",
            body: val.body || "",
            createdAt:
              typeof val.createdAt === "number" ? val.createdAt : Date.now(),
          }))
          .sort((a, b) => a.createdAt - b.createdAt)
          .slice(-120)

        setMessages(list)

        if (!hasInitializedStream) {
          hasInitializedStream = true
          lastSeenCount = list.length
          if (props.open) scrollToBottom(false)
          return
        }

        if (props.open) {
          lastSeenCount = list.length
          props.onUnreadCountChange?.(0)
          scrollToBottom(true)
        } else {
          const unread = Math.max(0, list.length - lastSeenCount)
          props.onUnreadCountChange?.(unread)
        }
      })

      onCleanup(() => {
        unsubscribe()
      })
    },
  )

  onCleanup(() => {
    if (closeTimer) clearTimeout(closeTimer)
  })

  const sendMessage = async (text: string) => {
    const clean = text.trim()
    if (!clean || sending()) return

    setSending(true)
    const payload: Required<RawLiveChatMessage> = {
      senderId: props.myPlayerId || "guest",
      senderName: props.myPlayerName.trim() || "Player",
      body: clean,
      createdAt: Date.now(),
    }

    try {
      const chatRef = ref(rtdb, props.channelPath)
      try {
        await push(chatRef, payload)
      } catch {
        await fetch(`${FIREBASE_DB_URL}/${props.channelPath}.json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      }
      setDraft("")
      scrollToBottom(true)
    } catch {
      // ignore send error
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = (e: Event) => {
    e.preventDefault()
    void sendMessage(draft())
  }

  const isVisible = createMemo(() => animPhase() !== "hidden")

  const groupedMessages = createMemo<LiveChatGroup[]>(() => {
    const groups: LiveChatGroup[] = []
    for (const msg of messages()) {
      const timeLabel = formatChatTime(msg.createdAt)
      const lastGroup = groups[groups.length - 1]
      const sameSender =
        Boolean(lastGroup) &&
        (lastGroup.senderId && msg.senderId
          ? lastGroup.senderId === msg.senderId
          : lastGroup.senderName === msg.senderName)
      if (lastGroup && sameSender && lastGroup.timeLabel === timeLabel) {
        lastGroup.messages.push(msg)
      } else {
        groups.push({
          id: msg.id,
          senderId: msg.senderId,
          senderName: msg.senderName,
          timeLabel,
          messages: [msg],
        })
      }
    }
    return groups
  })

  return (
    <div
      class={[
        "relative z-30 h-full shrink-0 overflow-hidden transition-[width] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)]",
        props.open
          ? "fixed inset-y-0 right-0 w-[88vw] max-w-[380px] md:static md:w-[360px] lg:w-[390px]"
          : isVisible()
            ? "fixed inset-y-0 right-0 w-[88vw] max-w-[380px] pointer-events-none md:static md:w-0"
            : "w-0 pointer-events-none",
      ]}
    >
      <Show when={isVisible()}>
        <aside
          aria-label="Live Chat"
          class={[
            "flex h-full w-full flex-col border-l border-white/15 bg-slate-950/92 text-slate-100 shadow-2xl",
            animPhase() === "open" ? "genie-chat-in" : "genie-chat-out",
          ]}
        >
          {/* Header */}
          <div class="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-3.5">
            <div class="flex min-w-0 items-center gap-2.5">
              <div class="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-cyan-400/35 bg-cyan-500/15 text-base">
                💬
                <span class="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-slate-950 bg-emerald-400" />
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <h2 class="font-display text-sm font-bold text-white">
                    Live Chat
                  </h2>
                  <span class="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-emerald-300 uppercase">
                    LIVE
                  </span>
                </div>
                <div class="truncate text-[10px] text-white/55">
                  {props.channelLabel} · {messages().length}{" "}
                  {props.locale === "id" ? "pesan" : "msgs"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => props.onClose()}
              title={props.locale === "id" ? "Tutup Live Chat" : "Close Live Chat"}
              class="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-xl border border-white/10 bg-white/5 text-xs font-bold text-white/70 transition hover:bg-white/15 hover:text-white"
              aria-label="Close live chat"
            >
              ✕
            </button>
          </div>

          {/* Messages Stream */}
          <div
            ref={(el) => {
              listContainerRef = el
            }}
            class="chat-scrollbar flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            <Show
              when={messages().length > 0}
              fallback={
                <div class="flex h-full flex-col items-center justify-center px-6 text-center">
                  <div class="mb-3 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/5 text-2xl">
                    💬
                  </div>
                  <p class="text-xs font-semibold text-white/75">
                    {props.locale === "id"
                      ? "Belum ada obrolan"
                      : "No messages yet"}
                  </p>
                  <p class="mt-1 text-[11px] text-white/45">
                    {props.locale === "id"
                      ? "Sapa lawan atau pemain lain sambil bermain tanpa menghentikan papan 3D!"
                      : "Say hello while playing without interrupting the 3D board!"}
                  </p>
                </div>
              }
            >
              <For each={groupedMessages()}>
                {(group) => {
                  const isMine = () =>
                    Boolean(props.myPlayerId) && group.senderId === props.myPlayerId

                  return (
                    <div
                      class={[
                        "flex flex-col gap-1",
                        isMine() ? "items-end" : "items-start",
                      ]}
                    >
                      <div
                        class={[
                          "flex items-center gap-1.5 px-1 text-[10px]",
                          isMine() ? "flex-row-reverse" : "flex-row",
                        ]}
                      >
                        <span class="font-semibold text-white/75">
                          {isMine()
                            ? props.locale === "id"
                              ? "Anda"
                              : "You"
                            : group.senderName}
                        </span>
                        <span class="font-mono text-[9px] text-white/40">
                          {group.timeLabel}
                        </span>
                      </div>

                      <div
                        class={[
                          "flex max-w-[85%] flex-col gap-1",
                          isMine() ? "items-end" : "items-start",
                        ]}
                      >
                        <For each={group.messages}>
                          {(msg, idx) => (
                            <div
                              class={[
                                "rounded-2xl px-3.5 py-2 text-xs leading-relaxed break-words shadow-md",
                                isMine()
                                  ? [
                                      "bg-linear-to-br from-violet-500/90 to-cyan-500/85 font-medium text-white",
                                      idx() === 0 ? "rounded-tr-sm" : "",
                                    ]
                                  : [
                                      "border border-white/10 bg-white/[0.07] text-slate-100",
                                      idx() === 0 ? "rounded-tl-sm" : "",
                                    ],
                              ]}
                            >
                              {msg.body}
                            </div>
                          )}
                        </For>
                      </div>
                    </div>
                  )
                }}
              </For>
            </Show>
          </div>

          {/* Quick Reactions */}
          <div class="chat-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-white/8 bg-white/[0.02] px-3 py-2">
            <For each={QUICK_REACTIONS}>
              {(emoji) => (
                <button
                  type="button"
                  onClick={() => void sendMessage(emoji)}
                  disabled={sending()}
                  class="shrink-0 cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-white/80 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  {emoji}
                </button>
              )}
            </For>
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            class="flex items-center gap-2 border-t border-white/10 bg-slate-900/90 p-3"
          >
            <input
              ref={(el) => {
                inputRef = el
              }}
              type="text"
              maxlength={280}
              value={draft()}
              onInput={(e) => setDraft(e.currentTarget.value)}
              placeholder={
                props.locale === "id"
                  ? "Ketik pesan live chat..."
                  : "Type a live chat message..."
              }
              class="min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.05] px-3.5 py-2.5 text-xs text-white placeholder-white/40 transition focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft().trim() || sending()}
              class="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-xl bg-linear-to-r from-violet-400 to-cyan-400 text-sm font-bold text-slate-950 shadow-lg transition hover:opacity-95 disabled:opacity-40"
              aria-label="Send message"
            >
              ➤
            </button>
          </form>
        </aside>
      </Show>
    </div>
  )
}
