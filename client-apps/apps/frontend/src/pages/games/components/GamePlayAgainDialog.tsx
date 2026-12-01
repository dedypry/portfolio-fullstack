import { For, Show } from "solid-js"
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui"
import { useFrontendI18n } from "../../../i18n/context.tsx"

export interface GamePlayAgainStat {
  label: string
  value: string | number | (() => string | number)
}

export interface GamePlayAgainDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  subtitle?: string
  stats?: GamePlayAgainStat[]
  secondaryLabel?: string
  onPlayAgain: () => void
}

export function GamePlayAgainDialog(props: GamePlayAgainDialogProps) {
  const { locale } = useFrontendI18n()

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent class="border-amber-400/25 bg-slate-900/95 text-slate-100">
        <DialogHeader class="items-center text-center">
          <div class="mb-2 grid h-14 w-14 place-items-center rounded-2xl border border-amber-400/35 bg-amber-400/15 text-3xl shadow-lg">
            🏆
          </div>
          <DialogTitle class="font-display text-xl font-bold text-white">
            {props.title}
          </DialogTitle>
          <DialogDescription class="space-y-1 text-slate-300">
            <Show when={props.subtitle}>
              {(subtitle) => (
                <span class="block font-medium text-amber-200">{subtitle()}</span>
              )}
            </Show>
            <span class="block text-slate-400">
              {locale() === "id"
                ? "Apakah Anda ingin bermain lagi?"
                : "Would you like to play again?"}
            </span>
          </DialogDescription>
        </DialogHeader>

        <Show when={props.stats && props.stats.length > 0}>
          <div
            class={[
              "mt-2 grid gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-center",
              (props.stats?.length ?? 0) >= 3 ? "grid-cols-3" : "grid-cols-2",
            ]}
          >
            <For each={props.stats}>
              {(stat) => (
                <div>
                  <div class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    {stat.label}
                  </div>
                  <div class="mt-0.5 font-mono text-base font-bold text-amber-300">
                    {typeof stat.value === "function" ? stat.value() : stat.value}
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>

        <DialogFooter class="sm:justify-center">
          <Button
            variant="outline"
            onClick={() => props.onOpenChange(false)}
            class="border-white/15 bg-white/5 text-white hover:bg-white/10"
          >
            {props.secondaryLabel ?? (locale() === "id" ? "Tutup" : "Close")}
          </Button>
          <Button
            onClick={props.onPlayAgain}
            class="bg-gradient-to-r from-accent to-cyan-neon font-bold text-ink-950 hover:opacity-95"
          >
            🔄 {locale() === "id" ? "Main Lagi" : "Play Again"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
