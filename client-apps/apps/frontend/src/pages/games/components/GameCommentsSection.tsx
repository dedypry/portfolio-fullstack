import { For, Show, createSignal, onCleanup, onSettled } from "solid-js"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import { getSavedGamePlayerName } from "./GameStartDialog.tsx"
import { rtdb, ref, onValue, push } from "../../../lib/firebase.ts"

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
  const [bodyText, setBodyText] = createSignal("")
  const [submitting, setSubmitting] = createSignal(false)

  // Active Reply Parent ID
  const [replyParentId, setReplyParentId] = createSignal<string | null>(null)
  const [replyBody, setReplyBody] = createSignal("")

  let unsubscribeFirebase: (() => void) | null = null

  const resolveCommenterName = (): string => {
    const fromGame = getSavedGamePlayerName()
    if (fromGame) return fromGame
    try {
      const fromComment = localStorage.getItem("dedypry:game_commenter_name")?.trim()
      if (fromComment) return fromComment
    } catch {
      // ignore
    }
    return locale() === "id" ? "Pemain" : "Player"
  }

  onSettled(() => {
    // Listen to Firebase Realtime Database for comments
    const commentsRef = ref(rtdb, `game_comments/${props.gameSlug}`)
    unsubscribeFirebase = onValue(commentsRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const flatList: GameCommentNode[] = []
        Object.entries(data).forEach(([key, val]: [string, any]) => {
          flatList.push({
            id: key,
            gameSlug: props.gameSlug,
            parentId: val.parentId || null,
            authorName: val.authorName || "Pemain",
            body: val.body || "",
            createdAt: val.createdAt || new Date().toISOString(),
            replies: [],
          })
        })

        // Sort flat list DESC by createdAt (newest first)
        flatList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

        // Build tree
        const map = new Map<string, GameCommentNode>()
        const rootNodes: GameCommentNode[] = []

        flatList.forEach((item) => map.set(item.id, { ...item, replies: [] }))

        map.forEach((node) => {
          if (node.parentId && map.has(node.parentId)) {
            map.get(node.parentId)!.replies.push(node)
          } else {
            rootNodes.push(node)
          }
        })

        setComments(rootNodes)
        setTotalCount(flatList.length)
      } else {
        fetchCommentsFallback()
      }
    })

    fetchCommentsFallback()
  })

  onCleanup(() => {
    if (unsubscribeFirebase) unsubscribeFirebase()
  })

  const fetchCommentsFallback = async () => {
    setLoading(true)
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || ""
      const res = await fetch(`${apiBase}/api/games/${props.gameSlug}/comments`)
      if (res.ok) {
        const json = await res.json()
        if (json.success && Array.isArray(json.data)) {
          if (comments().length === 0) {
            setComments(json.data)
            setTotalCount(json.count || 0)
          }
        }
      }
    } catch {
      // fallback
    } finally {
      setLoading(false)
    }
  }

  // Submit Top-Level Comment to Firebase & API
  const handleSubmit = async (e: Event) => {
    e.preventDefault()
    if (!bodyText().trim() || submitting()) return

    const commenter = resolveCommenterName()
    setSubmitting(true)

    const payload = {
      authorName: commenter,
      body: bodyText().trim(),
      parentId: null,
      createdAt: new Date().toISOString(),
    }

    try {
      // 1. Push to Firebase Realtime Database
      const commentsRef = ref(rtdb, `game_comments/${props.gameSlug}`)
      await push(commentsRef, payload)

      // 2. Sync to Backend REST API
      const apiBase = import.meta.env.VITE_API_BASE_URL || ""
      await fetch(`${apiBase}/api/games/${props.gameSlug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {})

      setBodyText("")
    } catch {
      // error
    } finally {
      setSubmitting(false)
    }
  }

  // Submit Reply Comment to Firebase & API
  const handleReplySubmit = async (e: Event, parentId: string) => {
    e.preventDefault()
    if (!replyBody().trim() || submitting()) return

    const commenter = resolveCommenterName()
    setSubmitting(true)

    const payload = {
      authorName: commenter,
      body: replyBody().trim(),
      parentId,
      createdAt: new Date().toISOString(),
    }

    try {
      // 1. Push to Firebase Realtime Database
      const commentsRef = ref(rtdb, `game_comments/${props.gameSlug}`)
      await push(commentsRef, payload)

      // 2. Sync to Backend REST API
      const apiBase = import.meta.env.VITE_API_BASE_URL || ""
      await fetch(`${apiBase}/api/games/${props.gameSlug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {})

      setReplyBody("")
      setReplyParentId(null)
    } catch {
      // error
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section class="mt-12 mx-auto max-w-3xl glass rounded-3xl p-6 sm:p-8 border-white/10 bg-white/[0.03]">
      <div class="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
        <h3 class="font-display text-xl font-bold text-white flex items-center gap-2">
          💬 {locale() === "id" ? "Komentar Pemain" : "Player Comments"}
          <span class="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-mono font-bold text-amber-300">
            {totalCount()}
          </span>
        </h3>
      </div>

      {/* Main Comment Form */}
      <form onSubmit={handleSubmit} class="space-y-4 mb-8">
        <div>
          <label class="block text-xs font-bold text-slate-300 mb-1">
            {locale() === "id" ? "Komentar Anda:" : "Your Comment:"}
          </label>
          <textarea
            required
            rows={3}
            placeholder={
              locale() === "id"
                ? "tulis komentar atau tanggapan..."
                : "write a comment or feedback..."
            }
            value={bodyText()}
            onInput={(e) => setBodyText(e.currentTarget.value)}
            class="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs text-white placeholder-white/40 focus:border-accent focus:outline-none transition resize-none"
          />
        </div>

        <div class="flex items-center justify-between">
          <div class="text-[11px] text-white/50">
            {locale() === "id" ? "Komentar sebagai:" : "Commenting as:"}{" "}
            <strong class="text-amber-300">{resolveCommenterName()}</strong>
          </div>
          <button
            type="submit"
            disabled={submitting()}
            class="rounded-2xl bg-gradient-to-r from-accent to-cyan-neon px-6 py-2.5 text-xs font-bold text-ink-950 shadow-lg transition hover:opacity-95 disabled:opacity-50"
          >
            {submitting()
              ? "Posting..."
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
            <textarea
              required
              rows={2}
              placeholder={
                props.locale === "id"
                  ? "balasan komentar..."
                  : "write a reply..."
              }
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
              {props.locale === "id" ? "Kirim Balasan" : "Post Reply"}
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
