import AOS from "aos"

let initialized = false

export function initAos(): void {
  if (initialized) return

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches

  AOS.init({
    duration: 650,
    easing: "ease-out-cubic",
    once: true,
    offset: 72,
    anchorPlacement: "top-bottom",
    disable: reduceMotion,
  })

  initialized = true
}

export function refreshAos(): void {
  initAos()
  requestAnimationFrame(() => {
    AOS.refreshHard()
  })
}
