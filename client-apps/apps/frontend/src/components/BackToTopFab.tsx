import { Show, createMemo, createSignal, onSettled } from "solid-js"
import { useRouter } from "@repo/libs"
import { useFrontendI18n } from "../i18n/context.tsx"
import { ArrowUpIcon } from "./Icons.tsx"

const SHOW_AFTER_PX = 360

export function BackToTopFab() {
  const { dict } = useFrontendI18n()
  const router = useRouter()
  const [visible, setVisible] = createSignal(false)

  const liftsAboveChat = createMemo(() => {
    const path = router.pathname().replace(/\/+$/, "") || "/"
    return path === "/" || path === "/en" || path === "/id"
  })

  onSettled(() => {
    const onScroll = () => {
      setVisible(window.scrollY > SHOW_AFTER_PX)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
    }
  })

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <Show when={visible()}>
      <button
        type="button"
        onClick={scrollToTop}
        class={[
          "fixed right-5 z-40 grid h-12 w-12 place-items-center rounded-full border border-white/15 bg-white/[0.08] text-white shadow-[0_8px_28px_rgba(0,0,0,0.35)] backdrop-blur-md transition hover:-translate-y-0.5 hover:border-accent/40 hover:bg-white/[0.12] focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-none",
          liftsAboveChat() ? "bottom-24" : "bottom-5",
        ]}
        aria-label={dict().footer.backToTop}
      >
        <ArrowUpIcon size={20} />
      </button>
    </Show>
  )
}