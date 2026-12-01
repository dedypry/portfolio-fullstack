import { For, Show } from "solid-js"
import type { PieceSymbol, Square } from "chess.js"

const PIECE_SVG: Record<string, string> = {
  wP: "/chess-pieces/wP.svg",
  wN: "/chess-pieces/wN.svg",
  wB: "/chess-pieces/wB.svg",
  wR: "/chess-pieces/wR.svg",
  wQ: "/chess-pieces/wQ.svg",
  wK: "/chess-pieces/wK.svg",
  bP: "/chess-pieces/bP.svg",
  bN: "/chess-pieces/bN.svg",
  bB: "/chess-pieces/bB.svg",
  bR: "/chess-pieces/bR.svg",
  bQ: "/chess-pieces/bQ.svg",
  bK: "/chess-pieces/bK.svg",
}

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"]
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1]

export interface Chess2dBoardProps {
  fen: string
  orientation: "w" | "b"
  selectedSquare: Square | null
  possibleMoves: Square[]
  lastMove: { from: Square; to: Square } | null
  getPiece: (
    square: Square,
  ) => { type: PieceSymbol; color: "w" | "b" } | undefined | null
  onSquareClick: (square: Square) => void
}

export function Chess2dBoard(props: Chess2dBoardProps) {
  const displayRanks = () =>
    props.orientation === "b" ? [...RANKS].reverse() : RANKS
  const displayFiles = () =>
    props.orientation === "b" ? [...FILES].reverse() : FILES

  return (
    <div class="relative aspect-square w-full max-w-[560px] select-none overflow-hidden rounded-2xl border-2 border-white/15 bg-slate-900 shadow-2xl">
      <div class="grid h-full w-full grid-cols-8 grid-rows-8">
        <For each={displayRanks()}>
          {(r) => (
            <For each={displayFiles()}>
              {(f) => {
                const sq = `${f}${r}` as Square
                const fileNum = FILES.indexOf(f) + 1
                const isDarkSquare = (fileNum + r) % 2 === 0

                const piece = () => {
                  void props.fen
                  return props.getPiece(sq)
                }
                const isSelected = () => props.selectedSquare === sq
                const isPossible = () => props.possibleMoves.includes(sq)
                const isLastMove = () =>
                  props.lastMove?.from === sq || props.lastMove?.to === sq

                return (
                  <button
                    type="button"
                    onClick={() => props.onSquareClick(sq)}
                    class={[
                      "relative flex h-full w-full cursor-pointer items-center justify-center p-0.5 transition-colors duration-150 sm:p-1",
                      isDarkSquare
                        ? "bg-[#769656] text-[#eeeed2]"
                        : "bg-[#eeeed2] text-[#769656]",
                      isSelected() ? "!bg-[#baca44]" : "",
                      isLastMove() ? "!bg-[#aaa23a]/80" : "",
                    ]}
                  >
                    <Show when={f === (props.orientation === "b" ? "h" : "a")}>
                      <span
                        class={[
                          "absolute top-0.5 left-1 select-none font-mono text-[9px] font-bold",
                          isDarkSquare
                            ? "text-[#eeeed2]/80"
                            : "text-[#769656]/80",
                        ]}
                      >
                        {r}
                      </span>
                    </Show>
                    <Show when={r === (props.orientation === "b" ? 8 : 1)}>
                      <span
                        class={[
                          "absolute right-1 bottom-0.5 select-none font-mono text-[9px] font-bold",
                          isDarkSquare
                            ? "text-[#eeeed2]/80"
                            : "text-[#769656]/80",
                        ]}
                      >
                        {f}
                      </span>
                    </Show>

                    <Show when={isPossible()}>
                      <div
                        class={[
                          "pointer-events-none absolute z-20 rounded-full",
                          piece()
                            ? "h-full w-full bg-emerald-400/30 ring-4 ring-emerald-400/80"
                            : "h-3.5 w-3.5 bg-emerald-600/80 ring-2 ring-white/60",
                        ]}
                      />
                    </Show>

                    <Show when={piece()}>
                      {(pc) => (
                        <img
                          src={
                            PIECE_SVG[
                              `${pc().color}${pc().type.toUpperCase()}`
                            ] ?? ""
                          }
                          alt={`${pc().color}${pc().type}`}
                          draggable={false}
                          class="pointer-events-none relative z-10 h-full w-full object-contain drop-shadow-md transition-transform duration-150 hover:scale-105"
                        />
                      )}
                    </Show>
                  </button>
                )
              }}
            </For>
          )}
        </For>
      </div>
    </div>
  )
}
