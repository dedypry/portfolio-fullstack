export function initSpotlightContainer(container: HTMLElement): () => void {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches

  if (reduceMotion || coarsePointer) {
    return () => {}
  }

  const onMove = (e: MouseEvent) => {
    const card = (e.target as Element).closest<HTMLElement>(".spotlight-card")
    if (!card) return
    const rect = card.getBoundingClientRect()
    card.style.setProperty("--spot-x", `${e.clientX - rect.left}px`)
    card.style.setProperty("--spot-y", `${e.clientY - rect.top}px`)
  }

  container.addEventListener("mousemove", onMove)

  return () => {
    container.removeEventListener("mousemove", onMove)
  }
}
