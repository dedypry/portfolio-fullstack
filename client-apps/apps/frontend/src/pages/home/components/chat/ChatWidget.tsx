import { For, Show, createSignal } from "solid-js"
import type { ProfileView } from "@repo/libs"
import {
  Alert,
  AlertDescription,
  Bubble,
  BubbleContent,
  Button,
  Message,
  TextInput,
  MessageContent,
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@repo/ui"
import { useFrontendI18n } from "../../../../i18n/context.tsx"
import { getChatEndpoint } from "../../../../lib/api.ts"
import {
  CloseIcon,
  MessageSquareIcon,
  RotateCcwIcon,
  SendIcon,
  SparklesIcon,
  StopIcon,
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

const assistantBubbleClass =
  "chat-bubble-assistant max-w-full *:data-[slot=bubble-content]:border-white/10 *:data-[slot=bubble-content]:bg-white/[0.04] *:data-[slot=bubble-content]:text-white/85"

const userBubbleClass =
  "chat-bubble-user max-w-full *:data-[slot=bubble-content]:border-accent/40 *:data-[slot=bubble-content]:bg-accent *:data-[slot=bubble-content]:text-white"

export function ChatWidget(props: ChatWidgetProps) {
  const { locale, dict } = useFrontendI18n()
  const [open, setOpen] = createSignal(false)
  const [messages, setMessages] = createSignal<ChatMessage[]>([])
  const [input, setInput] = createSignal("")
  const [streaming, setStreaming] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  let abortCtrl: AbortController | null = null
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

  const canSend = () => input().trim().length > 0 && !streaming()

  return (
    <div class="chat-fab-anchor fixed right-5 bottom-5 z-40 flex flex-col items-end">
      <Show when={open()}>
        <div
          data-chat-panel
          class="bg-ink-900 mb-3 flex h-[32rem] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-white/15 shadow-2xl"
        >
          <div class="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
            <div class="flex items-center gap-2.5">
              <span class="to-cyan-neon text-ink-950 grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-accent">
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
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                class="text-white/55 hover:bg-white/10 hover:text-white"
                onClick={resetChat}
                title={dict().chat.reset}
                aria-label={dict().chat.reset}
              >
                <RotateCcwIcon size={14} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                class="text-white/55 hover:bg-white/10 hover:text-white"
                onClick={() => setOpen(false)}
                aria-label={dict().chat.closeLabel}
              >
                <CloseIcon size={16} />
              </Button>
            </div>
          </div>

          <MessageScroller class="min-h-0 flex-1" stickToEnd>
            <MessageScrollerViewport class="h-full">
              <MessageScrollerContent
                class="gap-3 p-4"
                aria-busy={streaming() ? "true" : "false"}
              >
                <MessageScrollerItem>
                  <Message>
                    <MessageContent>
                      <Bubble variant="outline" class={assistantBubbleClass}>
                        <BubbleContent class="text-sm leading-relaxed">
                          {dict().chat.greeting}
                        </BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>

                <Show when={messages().length === 0}>
                  <MessageScrollerItem class="space-y-2 pt-1">
                    <div class="text-[11px] font-medium text-white/45">
                      {dict().chat.suggestionLabel}
                    </div>
                    <div class="flex scrollbar-none gap-2 overflow-x-auto overscroll-x-contain scroll-fade-x">
                      <For each={dict().chat.suggestions}>
                        {(s) => (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            class="text-accent-soft shrink-0 border-accent/30 bg-accent/10 hover:border-accent/60 hover:bg-accent/20"
                            onClick={() => void sendMessage(s.prompt)}
                          >
                            {s.label}
                          </Button>
                        )}
                      </For>
                    </div>
                  </MessageScrollerItem>
                </Show>

                <For each={messages()}>
                  {(msg) => (
                    <MessageScrollerItem
                      {...(msg.role === "user"
                        ? { "data-user-turn": true }
                        : {})}
                    >
                      <Message align={msg.role === "user" ? "end" : "start"}>
                        <MessageContent>
                          <Bubble
                            align={msg.role === "user" ? "end" : "start"}
                            variant={
                              msg.role === "user" ? "default" : "outline"
                            }
                            class={
                              msg.role === "user"
                                ? userBubbleClass
                                : assistantBubbleClass
                            }
                          >
                            <BubbleContent class="text-sm leading-relaxed">
                              <Show
                                when={msg.content.length > 0}
                                fallback={
                                  <span class="text-xs text-white/50">
                                    {dict().chat.typing}
                                  </span>
                                }
                              >
                                <Show
                                  when={msg.role === "assistant"}
                                  fallback={msg.content}
                                >
                                  <ChatMarkdown text={msg.content} />
                                </Show>
                              </Show>
                            </BubbleContent>
                          </Bubble>
                        </MessageContent>
                      </Message>
                    </MessageScrollerItem>
                  )}
                </For>

                <Show when={error()}>
                  {(errMsg) => (
                    <MessageScrollerItem>
                      <Alert
                        variant="destructive"
                        class="border-rose-500/30 bg-rose-500/10"
                      >
                        <AlertDescription class="text-xs text-rose-200">
                          {errMsg()}
                        </AlertDescription>
                      </Alert>
                    </MessageScrollerItem>
                  )}
                </Show>
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton class="bg-ink-900 border-white/15 text-white/80" />
          </MessageScroller>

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
              class="w-full"
              onSubmit={(e) => {
                e.preventDefault()
                void sendMessage()
              }}
            >
              <TextInput
                value={input()}
                onValueChange={setInput}
                placeholder={dict().chat.inputPlaceholder}
                disabled={streaming()}
                aria-label={dict().chat.inputPlaceholder}
                inputClass="h-9 border-white/10 bg-white/[0.04] pr-11 text-sm placeholder:text-white/40 focus:border-accent focus:ring-accent/25"
                rightElement={
                  <Show
                    when={streaming()}
                    fallback={
                      <Button
                        type="submit"
                        variant="default"
                        size="icon-sm"
                        class="chat-send-btn hover:bg-accent-glow rounded-lg bg-accent text-white"
                        disabled={!canSend()}
                        aria-label={dict().chat.send}
                        title={dict().chat.send}
                      >
                        <SendIcon size={15} />
                      </Button>
                    }
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      class="rounded-lg border-rose-400/30 text-rose-200 hover:bg-rose-500/15"
                      onClick={stopStreaming}
                      aria-label={dict().chat.stop}
                      title={dict().chat.stop}
                    >
                      <StopIcon size={14} />
                    </Button>
                  </Show>
                }
              />
            </form>
            <p class="mt-1.5 text-center text-[10px] text-white/35">
              {dict().chat.disclaimer}
            </p>
          </div>
        </div>
      </Show>

      <div class="chat-fab-trigger-wrap">
        <Button
          type="button"
          variant="gradient"
          class="chat-fab-trigger text-ink-950 ml-auto h-13 gap-2 rounded-full px-4 text-sm font-semibold"
          onClick={() => setOpen((v) => !v)}
          aria-label={dict().chat.bubbleLabel}
          aria-expanded={open() ? "true" : "false"}
        >
          <MessageSquareIcon class="chat-fab-icon" size={18} />
          <span class="hidden sm:inline">{dict().chat.title}</span>
        </Button>
      </div>
    </div>
  )
}
