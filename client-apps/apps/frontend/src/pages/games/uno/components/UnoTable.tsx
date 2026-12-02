import { For, Show, createMemo, createSignal, onSettled } from "solid-js"
import type { Language } from "@repo/libs/api"
import {
  UNO_COLOR_NAMES,
  canPlayCard,
  getTopDiscard,
  type UnoCard as UnoCardModel,
  type UnoColor,
  type UnoGameState,
  type UnoPlayer,
} from "../unoEngine.ts"
import { UnoCard } from "./UnoCard.tsx"

export interface UnoTableProps {
  state: UnoGameState
  myPlayerId: string
  locale: Language
  onPlayCard: (card: UnoCardModel) => void
  onDrawCard: () => void
  onPassTurn: () => void
  onShoutUno: () => void
  onCatchPlayer: (targetId: string) => void
}

const ACTIVE_COLOR_GLOW: Record<UnoColor, string> = {
  red: "from-rose-500/28 via-red-600/12 to-transparent",
  yellow: "from-amber-400/28 via-yellow-500/12 to-transparent",
  green: "from-emerald-500/28 via-green-600/12 to-transparent",
  blue: "from-sky-500/28 via-blue-600/12 to-transparent",
}

const ACTIVE_COLOR_DOT: Record<UnoColor, string> = {
  red: "bg-rose-500 shadow-rose-500/60",
  yellow: "bg-amber-400 shadow-amber-400/60",
  green: "bg-emerald-500 shadow-emerald-500/60",
  blue: "bg-sky-500 shadow-sky-500/60",
}

const ACTIVE_COLOR_RING: Record<UnoColor, string> = {
  red: "border-rose-400/40",
  yellow: "border-amber-300/45",
  green: "border-emerald-400/40",
  blue: "border-sky-400/40",
}

interface FlyingCardState {
  card: UnoCardModel
  left: number
  top: number
  dx: number
  dy: number
  rot: number
}

export function UnoTable(props: UnoTableProps) {
  let discardPileRef: HTMLDivElement | undefined
  let throwTimer: ReturnType<typeof setTimeout> | null = null
  const [flyingCard, setFlyingCard] = createSignal<FlyingCardState | null>(null)

  onSettled(() => () => {
    if (throwTimer) clearTimeout(throwTimer)
  })

  const handleHandCardClick = (card: UnoCardModel, e: MouseEvent) => {
    if (flyingCard()) return

    // For Wild cards, open the color picker right away
    if (card.color === "wild") {
      props.onPlayCard(card)
      return
    }

    const targetEl = e.currentTarget as HTMLElement | null
    if (!targetEl || !discardPileRef) {
      props.onPlayCard(card)
      return
    }

    const fromRect = targetEl.getBoundingClientRect()
    const toRect = discardPileRef.getBoundingClientRect()
    const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2)
    const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2)
    const rot = (Math.random() - 0.5) * 18

    setFlyingCard({
      card,
      left: fromRect.left,
      top: fromRect.top,
      dx,
      dy,
      rot,
    })

    throwTimer = setTimeout(() => {
      setFlyingCard(null)
      props.onPlayCard(card)
    }, 310)
  }

  const myIndex = createMemo(() => {
    const idx = props.state.players.findIndex((p) => p.id === props.myPlayerId)
    return idx >= 0 ? idx : 0
  })

  const myPlayer = createMemo<UnoPlayer | undefined>(
    () => props.state.players[myIndex()],
  )

  const currentPlayer = createMemo<UnoPlayer | undefined>(
    () => props.state.players[props.state.currentPlayerIndex],
  )

  const isMyTurn = createMemo(
    () =>
      props.state.status === "playing" &&
      currentPlayer()?.id === myPlayer()?.id,
  )

  // Opponents ordered clockwise starting from the seat after me
  const opponents = createMemo<UnoPlayer[]>(() => {
    const players = props.state.players
    if (players.length <= 1) return []
    const result: UnoPlayer[] = []
    const start = myIndex()
    for (let offset = 1; offset < players.length; offset++) {
      const p = players[(start + offset) % players.length]
      if (p) result.push(p)
    }
    return result
  })

  const topDiscard = createMemo(() => getTopDiscard(props.state))

  const prevDiscard = createMemo(() => {
    const pile = props.state.discardPile
    return pile.length >= 2 ? pile[pile.length - 2] : null
  })

  const hasAnyPlayableCard = createMemo(() => {
    const me = myPlayer()
    if (!me || !isMyTurn()) return false
    return me.hand.some((c) => canPlayCard(c, props.state))
  })

  const canShoutUno = createMemo(() => {
    const me = myPlayer()
    if (!me || props.state.status !== "playing") return false
    return me.hand.length <= 2 && me.hand.length >= 1 && !me.saidUno
  })

  const renderOpponentSeat = (opponent: UnoPlayer) => {
    const isActive = () =>
      props.state.status === "playing" && currentPlayer()?.id === opponent.id
    const canCatch = () =>
      props.state.status === "playing" &&
      opponent.hand.length === 1 &&
      !opponent.saidUno
    const visibleBacks = () => Math.min(opponent.hand.length, 7)

    return (
      <div
        class={[
          "relative flex flex-col items-center gap-1.5 rounded-2xl border px-3 py-2 backdrop-blur-md transition-all duration-300",
          isActive()
            ? "border-amber-400/70 bg-slate-900/90 shadow-[0_0_28px_rgba(251,191,36,0.28)]"
            : "border-white/10 bg-slate-900/65",
        ]}
      >
        <div class="flex items-center gap-2">
          <div
            class={[
              "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs",
              isActive()
                ? "border-amber-400/60 bg-amber-400/20"
                : "border-white/15 bg-white/8",
            ]}
          >
            {opponent.isBot ? "🤖" : "👤"}
          </div>
          <div class="min-w-0 text-left">
            <div class="flex items-center gap-1.5">
              <span class="max-w-[96px] truncate text-xs font-bold text-white">
                {opponent.name}
              </span>
              <Show when={opponent.saidUno && opponent.hand.length === 1}>
                <span class="rounded bg-rose-500 px-1.5 py-0.5 font-display text-[9px] font-black tracking-wider text-white shadow">
                  UNO!
                </span>
              </Show>
            </div>
            <div class="font-mono text-[10px] text-white/55">
              {opponent.hand.length}{" "}
              {props.locale === "id" ? "kartu" : "cards"} · {opponent.score} pts
            </div>
          </div>
        </div>

        {/* Mini card fan */}
        <div class="flex items-center justify-center -space-x-4 pt-0.5">
          <For each={Array.from({ length: visibleBacks() }, (_, idx) => idx)}>
            {(_, i) => (
              <div
                style={{
                  transform: `rotate(${(i() - (visibleBacks() - 1) / 2) * 5}deg)`,
                }}
              >
                <UnoCard faceDown size="xs" />
              </div>
            )}
          </For>
          <Show when={opponent.hand.length > 7}>
            <span class="z-10 ml-2 rounded-full border border-white/15 bg-slate-950/90 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white/80">
              +{opponent.hand.length - 7}
            </span>
          </Show>
        </div>

        {/* Catch UNO penalty button */}
        <Show when={canCatch()}>
          <button
            type="button"
            onClick={() => props.onCatchPlayer(opponent.id)}
            class="mt-1 animate-bounce cursor-pointer rounded-full bg-linear-to-r from-rose-500 to-amber-500 px-2.5 py-1 text-[10px] font-extrabold text-white shadow-lg transition hover:scale-105"
          >
            🚨 {props.locale === "id" ? "Tangkap UNO (+2)" : "Catch UNO (+2)"}
          </button>
        </Show>
      </div>
    )
  }

  return (
    <div class="relative flex h-full w-full flex-col justify-between overflow-hidden px-3 pt-16 pb-3 sm:px-6 sm:pt-18 sm:pb-4">
      {/* Dynamic ambient table glow matching active UNO color */}
      <div
        class={[
          "pointer-events-none absolute inset-0 bg-radial transition-colors duration-500",
          ACTIVE_COLOR_GLOW[props.state.activeColor],
        ]}
      />

      {/* Top Opponents Row */}
      <div class="relative z-10 flex w-full flex-wrap items-start justify-center gap-3 sm:gap-6">
        <For each={opponents()}>{(opp) => renderOpponentSeat(opp)}</For>
      </div>

      {/* Center Table: Direction Ring + Draw Pile + Discard Pile */}
      <div class="relative z-10 my-auto flex flex-col items-center justify-center py-2">
        <div class="relative flex items-center justify-center gap-6 sm:gap-10">
          {/* Rotating direction aura ring */}
          <div
            class={[
              "pointer-events-none absolute -inset-7 rounded-full border-2 border-dashed transition-colors duration-500 sm:-inset-10",
              ACTIVE_COLOR_RING[props.state.activeColor],
              props.state.direction === 1 ? "uno-spin-cw" : "uno-spin-ccw",
            ]}
          />

          {/* Draw Pile */}
          <div class="relative flex flex-col items-center gap-2">
            <div class="relative">
              {/* Stack depth layers */}
              <div class="pointer-events-none absolute top-1.5 left-1.5 opacity-60">
                <UnoCard faceDown size="md" />
              </div>
              <div class="pointer-events-none absolute top-0.5 left-0.5 opacity-80">
                <UnoCard faceDown size="md" />
              </div>

              <UnoCard
                faceDown
                size="md"
                interactive={isMyTurn() && !props.state.drawnCardId}
                onClick={
                  isMyTurn() && !props.state.drawnCardId
                    ? () => props.onDrawCard()
                    : undefined
                }
                class={
                  isMyTurn() &&
                  !props.state.drawnCardId &&
                  (!hasAnyPlayableCard() || props.state.pendingDrawCount > 0)
                    ? "ring-2 ring-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.45)] hover:-translate-y-1.5"
                    : isMyTurn() && !props.state.drawnCardId
                      ? "hover:-translate-y-1.5"
                      : ""
                }
              />

              {/* Remaining deck count */}
              <span class="pointer-events-none absolute -top-2 -right-2 rounded-full border border-white/20 bg-slate-950/90 px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow">
                {props.state.drawPile.length}
              </span>

              {/* Pending penalty badge */}
              <Show when={props.state.pendingDrawCount > 0}>
                <span class="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 animate-pulse rounded-full bg-rose-600 px-2.5 py-0.5 font-display text-xs font-black text-white shadow-lg">
                  +{props.state.pendingDrawCount}
                </span>
              </Show>
            </div>
            <span class="font-mono text-[10px] tracking-wider text-white/60 uppercase">
              {props.state.pendingDrawCount > 0 && isMyTurn()
                ? props.locale === "id"
                  ? `Tarik +${props.state.pendingDrawCount}`
                  : `Draw +${props.state.pendingDrawCount}`
                : props.locale === "id"
                  ? "Ambil Kartu"
                  : "Draw Pile"}
            </span>
          </div>

          {/* Discard Pile */}
          <div class="relative flex flex-col items-center gap-2">
            <div
              ref={(el) => {
                discardPileRef = el
              }}
              class="relative"
            >
              <Show when={prevDiscard()}>
                {(prev) => (
                  <div class="pointer-events-none absolute inset-0 -rotate-9 opacity-65">
                    <UnoCard card={prev()} size="md" />
                  </div>
                )}
              </Show>

              <Show when={topDiscard()} keyed>
                {(top) => (
                  <div class="uno-card-drop">
                    <UnoCard card={top} size="md" />
                  </div>
                )}
              </Show>
            </div>

            {/* Active Color & Direction Pill */}
            <div class="flex items-center gap-2 rounded-full border border-white/12 bg-slate-950/80 px-3 py-1 backdrop-blur-md">
              <span
                class={[
                  "h-2.5 w-2.5 rounded-full shadow-sm",
                  ACTIVE_COLOR_DOT[props.state.activeColor],
                ]}
              />
              <span class="font-mono text-[10px] font-bold tracking-wider text-white uppercase">
                {props.locale === "id"
                  ? UNO_COLOR_NAMES[props.state.activeColor].id
                  : UNO_COLOR_NAMES[props.state.activeColor].en}
              </span>
              <span class="text-xs text-white/60" title="Direction">
                {props.state.direction === 1 ? "↻" : "↺"}
              </span>
            </div>
          </div>
        </div>

        {/* Live Action Ticker */}
        <div class="mt-4 max-w-md rounded-full border border-white/10 bg-slate-950/75 px-4 py-1.5 text-center text-xs font-medium text-white/85 shadow-lg backdrop-blur-md">
          {props.locale === "id"
            ? props.state.lastAction.id
            : props.state.lastAction.en}
        </div>
      </div>

      {/* Bottom Player Area */}
      <div class="relative z-10 flex w-full flex-col items-center gap-2">
        {/* Player Action Bar */}
        <div class="flex flex-wrap items-center justify-center gap-2">
          <div
            class={[
              "flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md",
              isMyTurn()
                ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.25)]"
                : "border-white/12 bg-slate-900/75 text-white/70",
            ]}
          >
            <span
              class={[
                "h-2 w-2 rounded-full",
                isMyTurn() ? "animate-pulse bg-emerald-400" : "bg-white/35",
              ]}
            />
            <span>
              {isMyTurn()
                ? props.state.pendingDrawCount > 0
                  ? props.locale === "id"
                    ? `Giliran Anda! Balas +${props.state.pendingDrawType === "wild4" ? "4" : "2"} atau Tarik ${props.state.pendingDrawCount}`
                    : `Your Turn! Stack or Draw +${props.state.pendingDrawCount}`
                  : props.locale === "id"
                    ? "Giliran Anda!"
                    : "Your Turn!"
                : props.locale === "id"
                  ? `Giliran ${currentPlayer()?.name ?? "..."}`
                  : `${currentPlayer()?.name ?? "..."}'s Turn`}
            </span>
            <Show when={myPlayer()}>
              {(me) => (
                <span class="font-mono text-[10px] text-white/55">
                  · {me().hand.length} {props.locale === "id" ? "kartu" : "cards"}{" "}
                  · {me().score} pts
                </span>
              )}
            </Show>
          </div>

          {/* Shout UNO Button */}
          <Show when={canShoutUno()}>
            <button
              type="button"
              onClick={() => props.onShoutUno()}
              class="animate-pulse cursor-pointer rounded-full bg-linear-to-r from-rose-500 via-amber-400 to-rose-500 px-4 py-1.5 font-display text-xs font-black tracking-wider text-slate-950 shadow-[0_0_24px_rgba(244,63,94,0.55)] transition hover:scale-105 active:scale-95"
            >
              🔥 UNO!
            </button>
          </Show>

          {/* Pass Turn Button (after drawing a playable card) */}
          <Show when={isMyTurn() && props.state.drawnCardId}>
            <button
              type="button"
              onClick={() => props.onPassTurn()}
              class="cursor-pointer rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              {props.locale === "id" ? "Lewati (Pass)" : "Pass Turn"}
            </button>
          </Show>
        </div>

        {/* Player's Card Hand */}
        <Show when={myPlayer()}>
          {(me) => (
            <div class="chat-scrollbar flex w-full max-w-5xl items-end justify-start overflow-x-auto px-4 pt-6 pb-2 sm:justify-center">
              <div class="flex items-end -space-x-6 sm:-space-x-5">
                <For each={me().hand}>
                  {(card) => {
                    const isThrowingThis = () => flyingCard()?.card.id === card.id
                    const playable = () =>
                      !flyingCard() &&
                      isMyTurn() &&
                      canPlayCard(card, props.state)
                    const dimmed = () => isMyTurn() && !playable() && !isThrowingThis()

                    return (
                      <div
                        class={[
                          "transition-all duration-200 hover:z-30",
                          isThrowingThis() ? "pointer-events-none opacity-0" : "",
                        ]}
                      >
                        <UnoCard
                          card={card}
                          size="md"
                          playable={playable()}
                          dimmed={dimmed()}
                          interactive={playable()}
                          onClick={
                            playable()
                              ? (e) => handleHandCardClick(card, e)
                              : undefined
                          }
                        />
                      </div>
                    )
                  }}
                </For>
              </div>
            </div>
          )}
        </Show>
      </div>
      {/* Flying Card Animation Overlay (Hand -> Discard Pile) */}
      <Show when={flyingCard()}>
        {(fc) => (
          <div
            class="uno-card-throw pointer-events-none fixed z-50"
            style={{
              left: `${fc().left}px`,
              top: `${fc().top}px`,
              "--throw-dx": `${fc().dx}px`,
              "--throw-dy": `${fc().dy}px`,
              "--throw-rot": `${fc().rot}deg`,
            }}
          >
            <UnoCard card={fc().card} size="md" />
          </div>
        )}
      </Show>
    </div>
  )
}
