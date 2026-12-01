import { For, Show, createSignal, onSettled } from "solid-js"
import { useFrontendI18n } from "../../../i18n/context.tsx"

export interface GameCommentNode {
  id: string
  gameSlug: string
  parentId: string | null
  authorName: string
  body: string
  createdAt: string
  replies: GameCommentNode[]
}

interface GameCommentsSectionProps {
  gameSlug: string
}

function formatDate24h(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    const day = d.getDate()
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
    const month = months[d.getMonth()]
    const year = d.getFullYear()
    const hours = String(d.getHours()).padStart(2, "0")
    const mins = String(d.getMinutes()).padStart(2, "0")
    return `${day} ${month} ${year}, ${hours}:${mins}`
  } catch {
    return dateStr
  }
}

export function GameCommentsSection(props: GameCommentsSectionProps) {
  const { locale } = useFrontendI18n()

  const [comments, setComments] = createSignal<GameCommentNode[]>([])
  const [totalCount, setTotalCount] = createSignal(0)
  const [loading, setLoading] = createSignal(false)

  // Top-level Form State
  const [authorName, setAuthorName] = createSignal("")
  const [bodyText, setBodyText] = createSignal("")
  const [submitting, setSubmitting] = createSignal(false)

  // Active Reply Parent ID
  const [replyParentId, setReplyParentId] = createSignal<string | null>(null)
  const [replyName, setReplyName] = createSignal("")
  const [replyBody, setReplyBody] = createSignal("")

  // Load saved commenter name from localStorage
  onSettled(() => {
    try {
      const savedName = localStorage.getItem("dedypry:game_commenter_name") || ""
      if (savedName) {
        setAuthorName(savedName)
        setReplyName(savedName)
      }
    } catch {
      // ignore
    }
    fetchComments()
  })

  const fetchComments = async () => {
    setLoading(true)
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || ""
      const res = await fetch(`${apiBase}/api/games/${props.gameSlug}/comments`)
      if (res.ok) {
        const json = await res.json()
        if (json.success && Array.isArray(json.data)) {
          setComments(json.data)
          setTotalCount(json.count || 0)
        }
      }
    } catch {
      // fallback
    } finally {
      setLoading(false)
    }
  }

  // Submit Top-Level Comment
  const handleSubmit = async (e: Event) => {
    e.preventDefault()
    if (!authorName().trim() || !bodyText().trim() || submitting()) return

    setSubmitting(true)
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || ""
      const res = await fetch(`${apiBase}/api/games/${props.gameSlug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: authorName().trim(),
          body: bodyText().trim(),
        }),
      })

      if (res.ok) {
        // Save name to localStorage for future comments
        try {
          localStorage.setItem("dedypry:game_commenter_name", authorName().trim())
        } catch {
          // ignore
        }
        setBodyText("")
        await fetchComments()
      }
    } catch {
      // error handling
    } finally {
      setSubmitting(false)
    }
  }

  // Submit Reply Comment
  const handleReplySubmit = async (e: Event, parentId: string) => {
    e.preventDefault()
    if (!replyName().trim() || !replyBody().trim() || submitting()) return

    setSubmitting(true)
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || ""
      const res = await fetch(`${apiBase}/api/games/${props.gameSlug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: replyName().trim(),
          body: replyBody().trim(),
          parentId,
        }),
      })

      if (res.ok) {
        try {
          localStorage.setItem("dedypry:game_commenter_name", replyName().trim())
        } catch {
          // ignore
        }
        setReplyBody("")
        setReplyParentId(null)
        await fetchComments()
      }
    } catch {
      // error handling
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section class="mt-12 mx-auto max-w-3xl glass rounded-3xl p-6 sm:p-8 border-white/10 bg-white/[0.03]">
      <div class="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
        <h3 class="font-display text-xl font-bold text-white flex items-center gap-2">
          💬 {locale() === "id" ? "Komentar Pemain" : "Player Comments"}
          <span class="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-mono font-bold text-accent">
            {totalCount()}
          </span>
        </h3>
      </div>

      {/* Main Comment Form */}
      <form onSubmit={handleSubmit} class="space-y-4 mb-8">
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1">
            {locale() === "id" ? "Nama Anda:" : "Your Name:"}
          </label>
          <input
            type="text"
            required
            placeholder="masukkan nama anda..."
            value={authorName()}
            onInput={(e) => {
              setAuthorName(e.currentTarget.value)
              setReplyName(e.currentTarget.value)
            }}
            class="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs text-white placeholder-white/40 focus:border-accent focus:outline-none transition"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1">
            {locale() === "id" ? "Komentar:" : "Comment:"}
          </label>
          <textarea
            required
            rows={3}
            placeholder="tulis komentar atau tanggapan..."
            value={bodyText()}
            onInput={(e) => setBodyText(e.currentTarget.value)}
            class="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs text-white placeholder-white/40 focus:border-accent focus:outline-none transition resize-none"
          />
        </div>

        <div class="flex justify-end">
          <button
            type="submit"
            disabled={submitting()}
            class="rounded-2xl bg-gradient-to-r from-accent to-cyan-neon px-6 py-2.5 text-xs font-bold text-ink-950 shadow-lg transition hover:opacity-95 disabled:opacity-50"
          >
            {submitting()
              ? "Sending..."
              : locale() === "id"
              ? "Kirim Komentar"
              : "Post Comment"}
          </button>
        </div>
      </form>

      {/* Comments List */}
      <div class="space-y-4">
        <For each={comments()}>
          {(item) => (
            <CommentItem
              node={item}
              locale={locale()}
              replyParentId={replyParentId()}
              setReplyParentId={setReplyParentId}
              replyName={replyName()}
              setReplyName={setReplyName}
              replyBody={replyBody()}
              setReplyBody={setReplyBody}
              handleReplySubmit={handleReplySubmit}
              submitting={submitting()}
            />
          )}
        </For>

        <Show when={comments().length === 0 && !loading()}>
          <div class="text-center py-8 text-xs text-white/50 border border-dashed border-white/10 rounded-2xl">
            {locale() === "id"
              ? "Belum ada komentar. Jadilah yang pertama berkomentar!"
              : "No comments yet. Be the first to comment!"}
          </div>
        </Show>
      </div>
    </section>
  )
}

function CommentItem(props: {
  node: GameCommentNode
  locale: string
  replyParentId: string | null
  setReplyParentId: (id: string | null) => void
  replyName: string
  setReplyName: (val: string) => void
  replyBody: string
  setReplyBody: (val: string) => void
  handleReplySubmit: (e: Event, parentId: string) => void
  submitting: boolean
}) {
  const isReplying = () => props.replyParentId === props.node.id

  return (
    <div class="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-3 transition hover:border-white/20">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-3">
          <div class="grid h-8 w-8 place-items-center rounded-xl bg-cyan-600/30 font-mono text-xs font-bold text-cyan-300 border border-cyan-400/30">
            {props.node.authorName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div class="text-xs font-bold text-white">{props.node.authorName}</div>
            <div class="text-[10px] text-white/50">{formatDate24h(props.node.createdAt)}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            props.setReplyParentId(isReplying() ? null : props.node.id)
          }
          class="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white/80 hover:text-white hover:bg-white/10 transition"
        >
          {isReplying() ? "✕ Batal" : "↩️ Balas"}
        </button>
      </div>

      <p class="text-xs leading-relaxed text-white/85 pl-11">{props.node.body}</p>

      {/* Inline Reply Form */}
      <Show when={isReplying()}>
        <form
          onSubmit={(e) => props.handleReplySubmit(e, props.node.id)}
          class="ml-11 mt-3 space-y-3 rounded-2xl border border-cyan-400/30 bg-cyan-400/10 p-3"
        >
          <div>
            <input
              type="text"
              required
              placeholder="nama anda..."
              value={props.replyName}
              onInput={(e) => props.setReplyName(e.currentTarget.value)}
              class="w-full rounded-xl border border-white/10 bg-white/10 px-3 py-1.5 text-xs text-white placeholder-white/50 focus:outline-none"
            />
          </div>
          <div>
            <textarea
              required
              rows={2}
              placeholder="balasan komentar..."
              value={props.replyBody}
              onInput={(e) => props.setReplyBody(e.currentTarget.value)}
              class="w-full rounded-xl border border-white/10 bg-white/10 px-3 py-1.5 text-xs text-white placeholder-white/50 focus:outline-none resize-none"
            />
          </div>
          <div class="flex justify-end">
            <button
              type="submit"
              disabled={props.submitting}
              class="rounded-xl bg-accent px-4 py-1.5 text-xs font-bold text-ink-950 hover:opacity-95 disabled:opacity-50"
            >
              Kirim Balasan
            </button>
          </div>
        </form>
      </Show>

      {/* Nested Child Replies */}
      <Show when={props.node.replies.length > 0}>
        <div class="ml-8 mt-3 pl-3 border-l-2 border-cyan-400/30 space-y-3">
          <For each={props.node.replies}>
            {(child) => (
              <CommentItem
                node={child}
                locale={props.locale}
                replyParentId={props.replyParentId}
                setReplyParentId={props.setReplyParentId}
                replyName={props.replyName}
                setReplyName={props.setReplyName}
                replyBody={props.replyBody}
                setReplyBody={props.setReplyBody}
                handleReplySubmit={props.handleReplySubmit}
                submitting={props.submitting}
              />
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}
