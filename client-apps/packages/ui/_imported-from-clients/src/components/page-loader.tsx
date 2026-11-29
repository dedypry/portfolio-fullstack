import type { Component } from "solid-js"
import { Show } from "solid-js"
import brazamLogo from "../assets/brazam_logo.png"
import { cn } from "../lib/utils"

export type PageLoaderProps = {
  title?: string
  subtitle?: string
  logo?: string
  fullScreen?: boolean
  class?: string
}

export const PageLoader: Component<PageLoaderProps> = (props) => {
  const isFullScreen = () => props.fullScreen ?? true

  return (
    <div
      class={cn(
        "flex flex-col items-center justify-center p-6 bg-background text-foreground transition-all duration-300",
        isFullScreen()
          ? "fixed inset-0 z-50 min-h-screen w-screen"
          : "min-h-[400px] w-full rounded-lg border",
        props.class
      )}
    >
      {/* Background Ambient Glow */}
      <div class="absolute size-64 rounded-full bg-primary/10 blur-3xl pointer-events-none animate-pulse" />

      <div class="relative flex flex-col items-center text-center space-y-4 max-w-xs z-10">
        {/* Animated Logo Container */}
        <div class="relative flex size-16 items-center justify-center rounded-2xl bg-white p-2.5 shadow-lg border border-border/60">
          <img
            src={props.logo ?? brazamLogo}
            alt="Logo"
            class="size-full object-contain animate-bounce"
            style={{ "animation-duration": "2s" }}
          />
          <span class="absolute -inset-1 rounded-2xl border-2 border-primary/30 animate-ping opacity-75 pointer-events-none" />
        </div>

        {/* Loading Spinner Ring */}
        <div class="flex items-center justify-center gap-2 pt-1">
          <svg
            class="size-4 animate-spin text-primary shrink-0"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              class="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="4"
            />
            <path
              class="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span class="text-sm font-bold tracking-tight text-foreground">
            {props.title ?? "KainMart"}
          </span>
        </div>

        <Show when={props.subtitle ?? "Memeriksa sesi & memuat data..."}>
          <p class="text-xs text-muted-foreground font-medium animate-pulse">
            {props.subtitle ?? "Memeriksa sesi & memuat data..."}
          </p>
        </Show>
      </div>
    </div>
  )
}