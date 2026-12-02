import { Show } from "solid-js"
import type { UnoCard as UnoCardModel, UnoCardColor } from "../unoEngine.ts"

export interface UnoCardProps {
  card?: UnoCardModel
  faceDown?: boolean
  size?: "xs" | "sm" | "md" | "lg"
  playable?: boolean
  dimmed?: boolean
  selected?: boolean
  interactive?: boolean
  onClick?: (e: MouseEvent) => void
  class?: string
}

const COLOR_BG: Record<UnoCardColor, string> = {
  red: "from-rose-500 via-red-600 to-red-700",
  yellow: "from-amber-400 via-yellow-500 to-amber-600",
  green: "from-emerald-500 via-green-600 to-emerald-700",
  blue: "from-sky-500 via-blue-600 to-indigo-700",
  wild: "from-slate-800 via-slate-900 to-black",
}

const COLOR_TEXT: Record<UnoCardColor, string> = {
  red: "text-red-600",
  yellow: "text-amber-600",
  green: "text-emerald-600",
  blue: "text-blue-600",
  wild: "text-slate-900",
}

const SIZE_CLASSES: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "h-12 w-8 rounded-md p-[2px]",
  sm: "h-20 w-14 rounded-lg p-[3px]",
  md: "h-32 w-22 sm:h-36 sm:w-25 rounded-xl p-[4px]",
  lg: "h-38 w-26 sm:h-42 sm:w-29 rounded-2xl p-[5px]",
}

function getCornerLabel(card: UnoCardModel): string {
  switch (card.value) {
    case "skip":
      return "⊘"
    case "reverse":
      return "⇄"
    case "draw2":
      return "+2"
    case "wild":
      return "W"
    case "wild4":
      return "+4"
    default:
      return card.value
  }
}

export function UnoCard(props: UnoCardProps) {
  const size = () => props.size ?? "md"
  const isFaceDown = () => props.faceDown || !props.card

  const renderCenterGlyph = (card: UnoCardModel) => {
    const colorClass = COLOR_TEXT[card.color]

    if (card.value === "skip") {
      return (
        <svg
          viewBox="0 0 48 48"
          class={`h-9 w-9 sm:h-11 sm:w-11 drop-shadow-sm ${colorClass}`}
          fill="none"
          stroke="currentColor"
          stroke-width="5.5"
        >
          <circle cx="24" cy="24" r="15" />
          <line x1="13" y1="35" x2="35" y2="13" stroke-linecap="round" />
        </svg>
      )
    }

    if (card.value === "reverse") {
      return (
        <svg
          viewBox="0 0 48 48"
          class={`h-9 w-9 sm:h-11 sm:w-11 drop-shadow-sm ${colorClass}`}
          fill="none"
          stroke="currentColor"
          stroke-width="4.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 18h20l-5-5" />
          <path d="M36 30H16l5 5" />
        </svg>
      )
    }

    if (card.value === "draw2") {
      return (
        <div class="relative flex items-center justify-center">
          <div class="relative h-10 w-10 sm:h-12 sm:w-12">
            <div
              class={`absolute bottom-0.5 left-1 h-7 w-5 rounded border-2 border-white bg-linear-to-br ${COLOR_BG[card.color]} shadow`}
            />
            <div
              class={`absolute top-0.5 right-1 h-7 w-5 rounded border-2 border-white bg-linear-to-br ${COLOR_BG[card.color]} shadow`}
            />
          </div>
        </div>
      )
    }

    if (card.value === "wild") {
      return (
        <div class="grid h-11 w-11 sm:h-12 sm:w-12 -rotate-12 grid-cols-2 grid-rows-2 overflow-hidden rounded-full border-2 border-white shadow-md">
          <div class="bg-rose-500" />
          <div class="bg-sky-500" />
          <div class="bg-amber-400" />
          <div class="bg-emerald-500" />
        </div>
      )
    }

    if (card.value === "wild4") {
      return (
        <div class="relative h-11 w-12 sm:h-12 sm:w-14">
          <div class="absolute bottom-1 left-0.5 h-6 w-4 -rotate-12 rounded border border-white bg-rose-500 shadow" />
          <div class="absolute top-1 left-3 h-6 w-4 -rotate-3 rounded border border-white bg-sky-500 shadow" />
          <div class="absolute bottom-0.5 right-3 h-6 w-4 rotate-6 rounded border border-white bg-amber-400 shadow" />
          <div class="absolute top-0.5 right-0.5 h-6 w-4 rotate-15 rounded border border-white bg-emerald-500 shadow" />
        </div>
      )
    }

    return (
      <span
        class={[
          "font-display font-black italic tracking-tight drop-shadow-sm select-none",
          size() === "sm" ? "text-xl" : "text-3xl sm:text-4xl",
          colorClass,
        ]}
      >
        {card.value}
      </span>
    )
  }

  return (
    <button
      type="button"
      disabled={!props.interactive && !props.onClick}
      onClick={(e) => props.onClick?.(e)}
      class={[
        "relative shrink-0 bg-white shadow-xl transition-all duration-200 select-none",
        SIZE_CLASSES[size()],
        props.onClick ? "cursor-pointer" : "cursor-default",
        props.playable
          ? "-translate-y-2 ring-2 ring-white/90 shadow-[0_12px_28px_rgba(255,255,255,0.22)] hover:-translate-y-5 hover:scale-105"
          : "",
        props.selected ? "-translate-y-5 scale-105 ring-2 ring-cyan-300" : "",
        props.dimmed ? "opacity-55 saturate-75" : "",
        props.class ?? "",
      ]}
    >
      <Show
        when={!isFaceDown() && props.card}
        fallback={
          <div class="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit] bg-linear-to-br from-slate-900 via-zinc-900 to-black">
            <div class="h-[82%] w-[78%] -rotate-24 rounded-full bg-linear-to-br from-rose-600 to-red-700 shadow-inner" />
            <Show when={size() !== "xs"}>
              <span
                class={[
                  "font-display absolute -rotate-18 font-black tracking-wider text-amber-300 drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]",
                  size() === "sm" ? "text-[11px]" : "text-lg sm:text-xl",
                ]}
              >
                UNO
              </span>
            </Show>
          </div>
        }
      >
        {(card) => (
          <div
            class={[
              "relative flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit] bg-linear-to-br",
              COLOR_BG[card().color],
            ]}
          >
            {/* Inner subtle glossy highlight */}
            <div class="pointer-events-none absolute inset-0 bg-linear-to-tr from-black/15 via-transparent to-white/20" />

            {/* Top-left corner pip */}
            <span
              class={[
                "font-display absolute top-1 left-1.5 leading-none font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]",
                size() === "sm" ? "text-[10px]" : "text-xs sm:text-sm",
              ]}
            >
              {getCornerLabel(card())}
            </span>

            {/* Classic tilted white oval */}
            <div class="flex h-[68%] w-[82%] -rotate-22 items-center justify-center rounded-full bg-white/95 shadow-inner">
              <div class="rotate-22 flex items-center justify-center">
                {renderCenterGlyph(card())}
              </div>
            </div>

            {/* Bottom-right corner pip */}
            <span
              class={[
                "font-display absolute right-1.5 bottom-1 rotate-180 leading-none font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]",
                size() === "sm" ? "text-[10px]" : "text-xs sm:text-sm",
              ]}
            >
              {getCornerLabel(card())}
            </span>
          </div>
        )}
      </Show>
    </button>
  )
}
