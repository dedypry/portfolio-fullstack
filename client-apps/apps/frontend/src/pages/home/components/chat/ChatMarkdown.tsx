import { For } from "solid-js"

interface ChatMarkdownProps {
  text: string
}

interface TextSegment {
  type: "text" | "bold" | "code" | "link"
  content: string
  href?: string
}

function parseInline(line: string): TextSegment[] {
  const segments: TextSegment[] = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        content: line.slice(lastIndex, match.index),
      })
    }
    const token = match[0]
    if (token.startsWith("**") && token.endsWith("**")) {
      segments.push({ type: "bold", content: token.slice(2, -2) })
    } else if (token.startsWith("`") && token.endsWith("`")) {
      segments.push({ type: "code", content: token.slice(1, -1) })
    } else {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(token)
      if (linkMatch) {
        segments.push({
          type: "link",
          content: linkMatch[1]!,
          href: linkMatch[2]!,
        })
      } else {
        segments.push({ type: "text", content: token })
      }
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < line.length) {
    segments.push({ type: "text", content: line.slice(lastIndex) })
  }
  return segments
}

export function ChatMarkdown(props: ChatMarkdownProps) {
  const lines = () => props.text.split("\n")

  return (
    <div class="chat-markdown space-y-1.5 text-sm leading-relaxed">
      <For each={lines()}>
        {(line) => (
          <p class="break-words">
            <For each={parseInline(line)}>
              {(seg) => {
                if (seg.type === "bold") {
                  return <strong class="font-semibold">{seg.content}</strong>
                }
                if (seg.type === "code") {
                  return (
                    <code class="rounded bg-white/10 px-1 py-0.5 font-mono text-xs text-cyan-neon">
                      {seg.content}
                    </code>
                  )
                }
                if (seg.type === "link" && seg.href) {
                  return (
                    <a
                      href={seg.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-accent-soft underline underline-offset-2 hover:text-accent-glow"
                    >
                      {seg.content}
                    </a>
                  )
                }
                return <span>{seg.content}</span>
              }}
            </For>
          </p>
        )}
      </For>
    </div>
  )
}
