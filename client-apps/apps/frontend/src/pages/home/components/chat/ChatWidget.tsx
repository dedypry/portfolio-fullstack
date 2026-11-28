import { For, Show, createSignal } from "solid-js"
import type { ProfileView } from "@repo/libs"
import { useFrontendI18n } from "../../../../i18n/context.tsx"
import { getChatEndpoint } from "../../../../lib/api.ts"
import {
  CloseIcon,
  MessageSquareIcon,
  RotateCcwIcon,
  SendIcon,
  SparklesIcon,
} from "../../../../components/Icons.tsx"
import { ChatMarkdown } from "./ChatMarkdown.tsx"

interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
}

interface ChatWidgetProps {
  profile?: ProfileView | null
}

export function ChatWidget(props: ChatWidgetProps) {
  const { locale, dict } = useFrontendI18n()
  const [open, setOpen] = createSignal(false)
  const [messages, setMessages] = createSignal<ChatMessage[]>([])
  const [input, setInput] = createSignal("")
  const [streaming, setStreaming] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  let abortCtrl: AbortController | null = null
  let scrollEl: HTMLDivElement | undefined

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight
    })
  }

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input()).trim()
    if (!text || streaming()) return

    setError(null)
    if (!textOverride) setInput("")

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    }
    const assistantId = crypto.randomUUID()
    const nextHistory = [...messages(), userMsg]

    setMessages([
      ...nextHistory,
      { id: assistantId, role: "assistant", content: "" },
    ])
    setStreaming(true)
    scrollToBottom()

    abortCtrl = new AbortController()

    try {
      const response = await fetch(getChatEndpoint(), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang: locale(),
          messages: nextHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
        signal: abortCtrl.signal,
      })

      if (!response.ok || !response.body) {
        const errBody = await response.json().catch(() => null)
        throw new Error(errBody?.error || dict().chat.errorGeneric)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        accumulated += chunk

        const errIdx = accumulated.indexOf("__ERROR__:")
        if (errIdx !== -1) {
          const errMsg = accumulated.slice(errIdx + "__ERROR__:".length).trim()
          accumulated = accumulated.slice(0, errIdx).trim()
          setError(errMsg || dict().chat.errorGeneric)
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: accumulated } : m
          )
        )
        scrollToBottom()
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(err instanceof Error ? err.message : dict().chat.errorGeneric)
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantId && m.content === ""))
        )
      }
    } finally {
      abortCtrl = null
      setStreaming(false)
    }
  }

  const stopStreaming = () => {
    abortCtrl?.abort()
    setStreaming(false)
  }

  const resetChat = () => {
    stopStreaming()
    setMessages([])
    setError(null)
  }

  return (
    <div class="fixed right-5 bottom-5 z-40">
      <Show when={open()}>
        <div class="mb-3 flex h-[32rem] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-white/15 bg-ink-900 shadow-2xl">
          <div class="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
            <div class="flex items-center gap-2.5">
              <span class="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-accent to-cyan-neon text-ink-950">
                <SparklesIcon size={15} />
              </span>
              <div>
                <div class="text-sm font-semibold text-white">
                  {dict().chat.title}
                </div>
                <div class="flex items-center gap-1.5 text-[11px] text-white/55">
                  <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {dict().chat.online} · {dict().chat.poweredBy}
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                class="rounded-lg p-1.5 text-white/55 hover:bg-white/10 hover:text-white"
                title={dict().chat.reset}
              >
                <RotateCcwIcon size={14} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                class="rounded-lg p-1.5 text-white/55 hover:bg-white/10 hover:text-white"
                aria-label={dict().chat.closeLabel}
              >
                <CloseIcon size={16} />
              </button>
            </div>
          </div>

          <div
            ref={(el) => {
              scrollEl = el
            }}
            class="flex-1 space-y-3 overflow-y-auto p-4"
          >
            <div class="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-sm leading-relaxed text-white/85">
              {dict().chat.greeting}
            </div>

            <Show when={messages().length === 0}>
              <div class="space-y-2 pt-1">
                <div class="text-[11px] font-medium text-white/45">
                  {dict().chat.suggestionLabel}
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <For each={dict().chat.suggestions}>
                    {(s) => (
                      <button
                        type="button"
                        onClick={() => void sendMessage(s.prompt)}
                        class="rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-xs text-accent-soft transition hover:border-accent/60 hover:bg-accent/20"
                      >
                        {s.label}
                      </button>
                    )}
                  </For>
                </div>
              </div>
            </Show>

            <For each={messages()}>
              {(msg) => (
                <div
                  class={[
                    "flex",
                    msg.role === "user" ? "justify-end" : "justify-start",
                  ]}
                >
                  <div
                    class={[
                      "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm",
                      msg.role === "user"
                        ? "bg-accent text-white"
                        : "border border-white/10 bg-white/[0.04] text-white/85",
                    ]}
                  >
                    <Show
                      when={msg.content.length > 0}
                      fallback={
                        <span class="text-xs text-white/50">
                          {dict().chat.typing}
                        </span>
                      }
                    >
                      <ChatMarkdown text={msg.content} />
                    </Show>
                  </div>
                </div>
              )}
            </For>

            <Show when={error()}>
              {(errMsg) => (
                <div class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {errMsg()}
                </div>
              )}
            </Show>
          </div>

          <div class="border-t border-white/10 p-3">
            <Show when={props.profile}>
              {(prof) => (
                <div class="mb-2 flex items-center justify-between gap-2 text-[11px] text-white/45">
                  <span>{dict().chat.quickActionsTitle}</span>
                  <div class="flex gap-2">
                    <a
                      href={`mailto:${prof().email}`}
                      class="text-accent-soft hover:underline"
                    >
                      {dict().chat.quickActions.email}
                    </a>
                    <a
                      href={prof().linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-accent-soft hover:underline"
                    >
                      {dict().chat.quickActions.linkedin}
                    </a>
                  </div>
                </div>
              )}
            </Show>

            <form
              class="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void sendMessage()
              }}
            >
              <input
                type="text"
                value={input()}
                onInput={(e) => setInput(e.currentTarget.value)}
                placeholder={dict().chat.inputPlaceholder}
                class="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none focus:border-accent"
              />
              <Show
                when={streaming()}
                fallback={
                  <button
                    type="submit"
                    disabled={!input().trim()}
                    class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent text-white transition hover:bg-accent-glow disabled:opacity-40"
                    title={dict().chat.send}
                  >
                    <SendIcon size={15} />
                  </button>
                }
              >
                <button
                  type="button"
                  onClick={stopStreaming}
                  class="rounded-xl border border-rose-400/30 bg-rose-500/20 px-3 py-2 text-xs font-medium text-rose-200"
                >
                  {dict().chat.stop}
                </button>
              </Show>
            </form>
            <p class="mt-1.5 text-center text-[10px] text-white/35">
              {dict().chat.disclaimer}
            </p>
          </div>
        </div>
      </Show>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        class="ml-auto flex h-13 items-center gap-2 rounded-full bg-gradient-to-r from-accent to-cyan-neon px-4 text-sm font-semibold text-ink-950 shadow-glow transition hover:scale-105"
        aria-label={dict().chat.bubbleLabel}
      >
        <MessageSquareIcon size={18} />
        <span class="hidden sm:inline">{dict().chat.title}</span>
      </button>
    </div>
  )
}
