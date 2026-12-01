import { For, Show, createSignal, onCleanup, onSettled } from "solid-js"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import { onValue, push, ref, rtdb } from "../../../lib/firebase.ts"
import { FIREBASE_DB_URL } from "../../../lib/firebaseService.ts"
import { getSavedGamePlayerName } from "./GameStartDialog.tsx"

export interface GameCommentNode {
  id: string
  gameSlug: string
  parentId: string | null
  authorName: string
  body: string
  createdAt: string
  replies: GameCommentNode[]
}

interface RawFirebaseComment {
  parentId?: string | null
  authorName?: string
  body?: string
  createdAt?: string
}

interface GameCommentsSectionProps {
  gameSlug: string
}

function formatDate24h(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    const day = d.getDate()
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agu",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ]
    const month = months[d.getMonth()]
    const year = d.getFullYear()
    const hours = String(d.getHours()).padStart(2, "0")
    const mins = String(d.getMinutes()).padStart(2, "0")
    return `${day} ${month} ${year}, ${hours}:${mins}`
  } catch {
    return dateStr
  }
}

function buildCommentTree(
  gameSlug: string,
  rawMap: Record<string, RawFirebaseComment> | null,
): { tree: GameCommentNode[]; count: number } {
  if (!rawMap) return { tree: [], count: 0 }

  const flatList: GameCommentNode[] = Object.entries(rawMap).map(
    ([key, val]) => ({
      id: key,
      gameSlug,
      parentId: val.parentId ?? null,
      authorName: val.authorName || "Pemain",
      body: val.body || "",
      createdAt: val.createdAt || new Date().toISOString(),
      replies: [],
    }),
  )

  flatList.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )

  const map = new Map<string, GameCommentNode>()
  const rootNodes: GameCommentNode[] = []

  for (const item of flatList) {
    map.set(item.id, { ...item, replies: [] })
  }

  // Sort replies oldest-first inside threads while keeping root comments newest-first
  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.replies.unshift(node)
    } else {
      rootNodes.push(node)
    }
  }

  return { tree: rootNodes, count: flatList.length }
}

export function GameCommentsSection(props: GameCommentsSectionProps) {
  const { locale } = useFrontendI18n()

  const [comments, setComments] = createSignal<GameCommentNode[]>([])
  const [totalCount, setTotalCount] = createSignal(0)
  const [loading, setLoading] = createSignal(true)

  const [bodyText, setBodyText] = createSignal("")
  const [submitting, setSubmitting] = createSignal(false)

  const [replyParentId, setReplyParentId] = createSignal<string | null>(null)
  const [replyBody, setReplyBody] = createSignal("")

  let unsubscribeFirebase: (() => void) | null = null

  const resolveCommenterName = (): string => {
    const fromGame = getSavedGamePlayerName()
    if (fromGame) return fromGame
    try {
      const fromComment = localStorage
        .getItem("dedypry:game_commenter_name")
        ?.trim()
      if (fromComment) return fromComment
    } catch {
      // ignore
    }
    return locale() === "id" ? "Pemain" : "Player"
  }

  const fetchFirebaseRestComments = async () => {
    try {
      const res = await fetch(
        `${FIREBASE_DB_URL}/game_comments/${props.gameSlug}.json`,
      )
      if (res.ok) {
        const raw = (await res.json()) as Record<
          string,
          RawFirebaseComment
        > | null
        const { tree, count } = buildCommentTree(props.gameSlug, raw)
        setComments(tree)
        setTotalCount(count)
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  onSettled(() => {
    void fetchFirebaseRestComments()

    const commentsRef = ref(rtdb, `game_comments/${props.gameSlug}`)
    unsubscribeFirebase = onValue(commentsRef, (snapshot) => {
      const data = snapshot.val() as Record<string, RawFirebaseComment> | null
      const { tree, count } = buildCommentTree(props.gameSlug, data)
      setComments(tree)
      setTotalCount(count)
      setLoading(false)
    })
  })

  onCleanup(() => {
    if (unsubscribeFirebase) unsubscribeFirebase()
  })

  const postCommentToFirebase = async (payload: Required<RawFirebaseComment>) => {
    const commentsRef = ref(rtdb, `game_comments/${props.gameSlug}`)
    try {
      await push(commentsRef, payload)
      return
    } catch {
      // fallback to REST POST
    }
    await fetch(`${FIREBASE_DB_URL}/game_comments/${props.gameSlug}.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    await fetchFirebaseRestComments()
  }

  const handleSubmit = async (e: Event) => {
    e.preventDefault()
    if (!bodyText().trim() || submitting()) return

    const commenter = resolveCommenterName()
    setSubmitting(true)

    const payload: Required<RawFirebaseComment> = {
      authorName: commenter,
      body: bodyText().trim(),
      parentId: null,
      createdAt: new Date().toISOString(),
    }

    try {
      await postCommentToFirebase(payload)
      setBodyText("")
    } catch {
      // ignore
    } finally {
      setSubmitting(false)
    }
  }

  const handleReplySubmit = async (e: Event, parentId: string) => {
    e.preventDefault()
    if (!replyBody().trim() || submitting()) return

    const commenter = resolveCommenterName()
    setSubmitting(true)

    const payload: Required<RawFirebaseComment> = {
      authorName: commenter,
      body: replyBody().trim(),
      parentId,
      createdAt: new Date().toISOString(),
    }

    try {
      await postCommentToFirebase(payload)
      setReplyBody("")
      setReplyParentId(null)
    } catch {
      // ignore
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section class="glass mx-auto mt-12 max-w-3xl rounded-3xl border-white/10 bg-white/[0.03] p-6 sm:p-8">
      <div class="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
        <h3 class="flex items-center gap-2 font-display text-xl font-bold text-white">
          💬 {locale() === "id" ? "Komentar Pemain" : "Player Comments"}
          <span class="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300">
            {totalCount()}
          </span>
        </h3>
      </div>

      <form onSubmit={handleSubmit} class="mb-8 space-y-4">
        <div>
          <label class="mb-1 block text-xs font-bold text-slate-300">
            {locale() === "id" ? "Komentar:" : "Comment:"}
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
            class="w-full resize-none rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs text-white placeholder-white/40 transition focus:border-accent focus:outline-none"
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
          <div class="rounded-2xl border border-dashed border-white/10 py-8 text-center text-xs text-white/50">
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
    <div class="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-white/20">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-3">
          <div class="grid h-8 w-8 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-600/30 font-mono text-xs font-bold text-cyan-300">
            {props.node.authorName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div class="text-xs font-bold text-white">
              {props.node.authorName}
            </div>
            <div class="text-[10px] text-white/50">
              {formatDate24h(props.node.createdAt)}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            props.setReplyParentId(isReplying() ? null : props.node.id)
          }
          class="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          {isReplying() ? "✕ Batal" : "↩️ Balas"}
        </button>
      </div>

      <p class="pl-11 text-xs leading-relaxed text-white/85">
        {props.node.body}
      </p>

      <Show when={isReplying()}>
        <form
          onSubmit={(e) => props.handleReplySubmit(e, props.node.id)}
          class="mt-3 ml-11 space-y-3 rounded-2xl border border-cyan-400/30 bg-cyan-400/10 p-3"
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
              class="w-full resize-none rounded-xl border border-white/10 bg-white/10 px-3 py-1.5 text-xs text-white placeholder-white/50 focus:outline-none"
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

      <Show when={props.node.replies.length > 0}>
        <div class="mt-3 ml-8 space-y-3 border-l-2 border-cyan-400/30 pl-3">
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
