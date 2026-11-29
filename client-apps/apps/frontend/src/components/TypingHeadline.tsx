import {
  Show,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
} from "solid-js"

interface TypingHeadlineProps {
  line1: string
  highlight: string
  class?: string
  /** Milliseconds per character */
  speed?: number
  /** Delay before typing starts */
  startDelay?: number
}

export function TypingHeadline(props: TypingHeadlineProps) {
  const [charCount, setCharCount] = createSignal(0)
  const [typing, setTyping] = createSignal(true)

  const fullText = createMemo(() =>
    `${props.line1} ${props.highlight}`.trimEnd()
  )

  const splitIndex = createMemo(() => props.line1.length)

  const segments = createMemo(() => {
    const full = fullText()
    const n = Math.min(charCount(), full.length)
    const split = splitIndex()

    if (n <= split) {
      return { plain: full.slice(0, n), gradient: "" }
    }

    return {
      plain: full.slice(0, split + 1),
      gradient: full.slice(split + 1, n),
    }
  })

  createEffect(
    () =>
      [props.line1, props.highlight, props.speed, props.startDelay] as const,
    () => {
      const full = fullText()
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches

      if (reduceMotion) {
        setCharCount(full.length)
        setTyping(false)
        return
      }

      setCharCount(0)
      setTyping(true)

      let interval: ReturnType<typeof setInterval> | undefined
      let index = 0

      const start = () => {
        const speed = props.speed ?? 42
        interval = setInterval(() => {
          index += 1
          if (index >= full.length) {
            setCharCount(full.length)
            setTyping(false)
            if (interval) clearInterval(interval)
            return
          }
          setCharCount(index)
        }, speed)
      }

      const delay = props.startDelay ?? 320
      const startTimer = setTimeout(start, delay)

      onCleanup(() => {
        clearTimeout(startTimer)
        if (interval) clearInterval(interval)
      })
    }
  )

  return (
    <span class={props.class} aria-label={fullText()}>
      <span aria-hidden="true">
        {segments().plain}
        <span class="gradient-text">{segments().gradient}</span>
        <Show when={typing()}>
          <span class="typewriter-caret" />
        </Show>
      </span>
    </span>
  )
}
