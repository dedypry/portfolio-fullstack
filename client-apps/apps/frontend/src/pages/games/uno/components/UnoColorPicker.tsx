import { For, Show } from "solid-js"
import type { Language } from "@repo/libs/api"
import { UNO_COLORS, UNO_COLOR_NAMES, type UnoColor } from "../unoEngine.ts"

export interface UnoColorPickerProps {
  open: boolean
  locale: Language
  onSelect: (color: UnoColor) => void
  onCancel: () => void
}

const COLOR_STYLES: Record<UnoColor, string> = {
  red: "from-rose-500 to-red-600 shadow-rose-500/35 hover:shadow-rose-500/55",
  yellow: "from-amber-400 to-yellow-500 text-slate-950 shadow-amber-400/35 hover:shadow-amber-400/55",
  green: "from-emerald-500 to-green-600 shadow-emerald-500/35 hover:shadow-emerald-500/55",
  blue: "from-sky-500 to-blue-600 shadow-sky-500/35 hover:shadow-sky-500/55",
}

export function UnoColorPicker(props: UnoColorPickerProps) {
  return (
    <Show when={props.open}>
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div class="w-full max-w-xs rounded-3xl border border-white/15 bg-slate-900/95 p-6 text-center shadow-2xl">
          <div class="text-xs font-mono tracking-[0.2em] text-white/55 uppercase">
            WILD CARD
          </div>
          <h3 class="font-display mt-1.5 text-xl font-bold text-white">
            {props.locale === "id" ? "Pilih Warna Aktif" : "Choose Active Color"}
          </h3>

          <div class="mt-5 grid grid-cols-2 gap-3">
            <For each={UNO_COLORS}>
              {(color) => (
                <button
                  type="button"
                  onClick={() => props.onSelect(color)}
                  class={[
                    "cursor-pointer rounded-2xl bg-linear-to-br px-4 py-5 font-display text-base font-extrabold text-white shadow-lg transition hover:scale-105 active:scale-95",
                    COLOR_STYLES[color],
                  ]}
                >
                  {props.locale === "id"
                    ? UNO_COLOR_NAMES[color].id
                    : UNO_COLOR_NAMES[color].en}
                </button>
              )}
            </For>
          </div>

          <button
            type="button"
            onClick={() => props.onCancel()}
            class="mt-4 w-full cursor-pointer rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-semibold text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            {props.locale === "id" ? "Batal" : "Cancel"}
          </button>
        </div>
      </div>
    </Show>
  )
}
