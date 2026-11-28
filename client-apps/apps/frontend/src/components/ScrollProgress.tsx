import { createSignal, onSettled } from "solid-js"

export function ScrollProgress() {
  const [progress, setProgress] = createSignal(0)

  onSettled(() => {
    const onScroll = () => {
      const doc = document.documentElement
      const total = doc.scrollHeight - doc.clientHeight
      setProgress(total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
    }
  })

  return (
    <div
      class="fixed top-0 left-0 right-0 z-50 h-0.5 bg-transparent pointer-events-none"
      aria-hidden="true"
    >
      <div
        class="h-full bg-gradient-to-r from-accent via-accent-soft to-cyan-neon transition-[width] duration-150"
        style={{ width: `${progress()}%` }}
      />
    </div>
  )
}
