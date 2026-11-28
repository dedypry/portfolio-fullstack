import AOS, { type AosOptions } from "aos"
import "aos/dist/aos.css"
import { onSettled } from "solid-js"

export const DEFAULT_AOS_OPTIONS: AosOptions = {
  duration: 700,
  easing: "ease-out-cubic",
  once: true,
  offset: 60,
}

/** Initialize AOS with default options merged with optional overrides. */
export function initAos(options?: AosOptions): void {
  if (typeof window === "undefined") {
    return
  }
  AOS.init({ ...DEFAULT_AOS_OPTIONS, ...options })
}

/** Refresh AOS calculations after DOM updates. */
export function refreshAos(hard = false): void {
  if (typeof window === "undefined") {
    return
  }
  if (hard) {
    AOS.refreshHard()
    return
  }
  AOS.refresh()
}

/** Solid 2.0 lifecycle helper to initialize AOS once the component settles. */
export function useAos(options?: AosOptions): void {
  onSettled(() => {
    initAos(options)
  })
}

export { AOS, type AosOptions }
