import { For, Show } from "solid-js"
import type { Language } from "@repo/libs/api"

export interface Chess3dHistoryDrawerProps {
  open: boolean
  onClose: () => void
  locale: Language
  history: string[]
  fen: string
  isGameOver: boolean
  onUndo: () => void
  onNewGame: () => void
}

export function Chess3dHistoryDrawer(props: Chess3dHistoryDrawerProps) {
  return (
    <Show when={props.open}>
      <div
        role="dialog"
        aria-modal="true"
        class="fixed inset-0 z-50 flex justify-end bg-slate-950/65 backdrop-blur-xs"
        onClick={(e) => {
          if (e.target === e.currentTarget) props.onClose()
        }}
      >
        <aside class="flex h-full w-full max-w-sm flex-col border-l border-white/15 bg-slate-900/95 text-slate-100 shadow-2xl backdrop-blur-xl">
          <div class="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div class="flex items-center gap-2">
              <span class="text-lg">📜</span>
              <h2 class="font-display text-base font-bold text-white">
                {props.locale === "id"
                  ? "Catatan Langkah (PGN)"
                  : "Move History (PGN)"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => props.onClose()}
              class="grid h-8 w-8 cursor-pointer place-items-center rounded-xl border border-white/10 bg-white/5 text-xs text-white/70 transition hover:bg-white/15 hover:text-white"
              aria-label="Close history"
            >
              ✕
            </button>
          </div>

          <div class="border-b border-white/10 bg-white/[0.02] px-5 py-2.5">
            <div class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              FEN
            </div>
            <div
              class="mt-0.5 truncate font-mono text-[11px] text-white/60"
              title={props.fen}
            >
              {props.fen}
            </div>
          </div>

          <div class="flex-1 overflow-y-auto p-5 font-mono text-xs">
            <Show
              when={props.history.length > 0}
              fallback={
                <div class="py-12 text-center text-white/45 italic">
                  {props.locale === "id"
                    ? "Belum ada langkah"
                    : "No moves played yet"}
                </div>
              }
            >
              <div class="grid grid-cols-2 gap-x-4 gap-y-2">
                <For each={props.history}>
                  {(move, idx) => (
                    <Show when={idx() % 2 === 0}>
                      <div class="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-white/85">
                        <span class="min-w-[22px] text-white/40">
                          {Math.floor(idx() / 2) + 1}.
                        </span>
                        <span class="font-bold text-white">{move}</span>
                        <Show when={props.history[idx() + 1]}>
                          <span class="ml-auto text-slate-300">
                            {props.history[idx() + 1]}
                          </span>
                        </Show>
                      </div>
                    </Show>
                  )}
                </For>
              </div>
            </Show>
          </div>

          <div class="flex gap-2 border-t border-white/10 p-4">
            <button
              type="button"
              onClick={() => {
                props.onUndo()
              }}
              disabled={props.history.length === 0 || props.isGameOver}
              class="flex-1 cursor-pointer rounded-xl border border-white/15 bg-white/5 py-2.5 text-center text-xs font-bold text-white transition hover:bg-white/10 disabled:opacity-40"
            >
              ↩️ Undo
            </button>
            <button
              type="button"
              onClick={() => {
                props.onNewGame()
                props.onClose()
              }}
              class="flex-1 cursor-pointer rounded-xl bg-linear-to-r from-accent to-cyan-neon py-2.5 text-center text-xs font-bold text-ink-950 shadow-lg transition hover:opacity-95"
            >
              🔄 {props.locale === "id" ? "Game Baru" : "New Game"}
            </button>
          </div>
        </aside>
      </div>
    </Show>
  )
}
