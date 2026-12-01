import { For, Show } from "solid-js"
import type { CommentNode } from "@repo/libs"
import { SparklesIcon } from "../../../components/Icons.tsx"

export function CommentBranch(props: {
  node: CommentNode
  depth: number
  onReply: (node: CommentNode) => void
  aiBadge: string
  locale: "en" | "id"
}) {
  const formatted = () =>
    new Intl.DateTimeFormat(props.locale === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(props.node.createdAt))

  return (
    <div
      class={[
        "rounded-2xl border border-white/10 bg-white/[0.03] p-4",
        props.depth > 0 ? "mt-3 ml-5 border-accent/20" : "",
      ]}
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <Show
            when={props.node.authorWebsite}
            fallback={
              <span class="text-sm font-semibold text-white">
                {props.node.authorName}
              </span>
            }
          >
            {(url) => (
              <a
                href={url()}
                target="_blank"
                rel="noopener noreferrer"
                class="text-accent-soft text-sm font-semibold hover:underline"
              >
                {props.node.authorName}
              </a>
            )}
          </Show>
          <Show when={props.node.isAiReply}>
            <span class="border-cyan-neon/30 bg-cyan-neon/10 text-cyan-neon inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium">
              <SparklesIcon size={10} />
              {props.aiBadge}
            </span>
          </Show>
        </div>

        <span class="text-xs text-white/45">{formatted()}</span>
      </div>

      <p class="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-white/80">
        {props.node.body}
      </p>

      <button
        type="button"
        onClick={() => props.onReply(props.node)}
        class="text-accent-soft mt-2 text-xs font-medium hover:underline"
      >
        Reply
      </button>

      <Show when={props.node.replies.length > 0}>
        <div class="mt-2">
          <For each={props.node.replies}>
            {(child) => (
              <CommentBranch
                node={child}
                depth={props.depth + 1}
                onReply={props.onReply}
                aiBadge={props.aiBadge}
                locale={props.locale}
              />
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}
