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
                class="text-sm font-semibold text-accent-soft hover:underline"
              >
                {props.node.authorName}
              </a>
            )}
          </Show>
          <Show when={props.node.isAiReply}>
            <span class="inline-flex items-center gap-1 rounded-full border border-cyan-neon/30 bg-cyan-neon/10 px-2 py-0.5 text-[10px] font-medium text-cyan-neon">
              <SparklesIcon size={10} />
              {props.aiBadge}
            </span>
          </Show>
        </div>

        <span class="text-xs text-white/45">{formatted()}</span>
      </div>

      <p class="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/80">
        {props.node.body}
      </p>

      <button
        type="button"
        onClick={() => props.onReply(props.node)}
        class="mt-2 text-xs font-medium text-accent-soft hover:underline"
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
