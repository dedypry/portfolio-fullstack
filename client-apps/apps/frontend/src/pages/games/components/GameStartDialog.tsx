import { createEffect } from "solid-js"
import * as v from "valibot"
import { createForm, setValues, valiForm, type SubmitHandler } from "@repo/libs"
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  TextInput,
} from "@repo/ui"
import { useFrontendI18n } from "../../../i18n/context.tsx"

export type GameThemeId = "chess" | "chess3d" | "quiz" | "sudoku" | "uno"

export interface GameStartDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  gameId: GameThemeId
  gameTitle: string
  initialName?: string
  onConfirmStart: (playerName: string) => void
}

const PLAYER_NAME_KEY = "dedypry:game_player_name"
const COMMENTER_NAME_KEY = "dedypry:game_commenter_name"
const PENDING_START_KEY = "dedypry:pending_game_start"

export function getSavedGamePlayerName(): string {
  if (typeof window === "undefined") return ""
  try {
    return (
      window.sessionStorage.getItem(PLAYER_NAME_KEY)?.trim() ||
      window.localStorage.getItem(PLAYER_NAME_KEY)?.trim() ||
      ""
    )
  } catch {
    return ""
  }
}

export function saveGamePlayerName(name: string): string {
  const clean = name.trim()
  if (typeof window !== "undefined" && clean) {
    try {
      window.sessionStorage.setItem(PLAYER_NAME_KEY, clean)
      window.localStorage.setItem(PLAYER_NAME_KEY, clean)
      window.localStorage.setItem(COMMENTER_NAME_KEY, clean)
    } catch {
      // ignore storage failure
    }
  }
  return clean
}

export function markPendingGameAutoStart(gameId: GameThemeId): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(PENDING_START_KEY, gameId)
  } catch {
    // ignore
  }
}

export function consumePendingGameAutoStart(gameId: GameThemeId): boolean {
  if (typeof window === "undefined") return false
  try {
    const val = window.sessionStorage.getItem(PENDING_START_KEY)
    if (val === gameId) {
      window.sessionStorage.removeItem(PENDING_START_KEY)
      return true
    }
    return false
  } catch {
    return false
  }
}

interface ThemeStyle {
  icon: string
  badge: string
  border: string
  glow: string
  iconBox: string
  badgeClass: string
  buttonClass: string
}

const GAME_THEME_STYLES: Record<GameThemeId, ThemeStyle> = {
  chess: {
    icon: "♟️",
    badge: "CHESS ARENA",
    border: "border-amber-400/35",
    glow: "from-amber-500/20 via-orange-500/10 to-transparent",
    iconBox: "border-amber-400/40 bg-amber-400/15 text-amber-300",
    badgeClass: "border-amber-400/40 bg-amber-400/15 text-amber-300",
    buttonClass:
      "bg-linear-to-r from-amber-400 to-orange-400 text-slate-950 font-bold hover:opacity-95",
  },
  chess3d: {
    icon: "👑",
    badge: "3D WEBGL ARENA",
    border: "border-violet-400/35",
    glow: "from-violet-500/25 via-indigo-500/10 to-transparent",
    iconBox: "border-violet-400/40 bg-violet-400/15 text-violet-300",
    badgeClass: "border-violet-400/40 bg-violet-400/15 text-violet-300",
    buttonClass:
      "bg-linear-to-r from-violet-400 to-cyan-400 text-slate-950 font-bold hover:opacity-95",
  },
  quiz: {
    icon: "⚡",
    badge: "TECH QUIZ ARENA",
    border: "border-cyan-400/35",
    glow: "from-cyan-500/20 via-teal-500/10 to-transparent",
    iconBox: "border-cyan-400/40 bg-cyan-400/15 text-cyan-300",
    badgeClass: "border-cyan-400/40 bg-cyan-400/15 text-cyan-300",
    buttonClass:
      "bg-linear-to-r from-cyan-400 to-emerald-400 text-slate-950 font-bold hover:opacity-95",
  },
  sudoku: {
    icon: "🧩",
    badge: "3D SUDOKU ARENA",
    border: "border-sky-400/35",
    glow: "from-sky-500/25 via-indigo-500/10 to-transparent",
    iconBox: "border-sky-400/40 bg-sky-400/15 text-sky-300",
    badgeClass: "border-sky-400/40 bg-sky-400/15 text-sky-300",
    buttonClass:
      "bg-linear-to-r from-sky-400 to-indigo-400 text-slate-950 font-bold hover:opacity-95",
  },
  uno: {
    icon: "🃏",
    badge: "UNO CARD ARENA",
    border: "border-rose-400/40",
    glow: "from-rose-500/25 via-amber-500/12 to-transparent",
    iconBox: "border-rose-400/40 bg-rose-500/15 text-rose-300",
    badgeClass: "border-amber-400/40 bg-amber-400/15 text-amber-300",
    buttonClass:
      "bg-linear-to-r from-rose-500 via-amber-400 to-sky-500 text-slate-950 font-bold hover:opacity-95",
  },
}

const PlayerNameSchema = v.object({
  playerName: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(2, "Minimal 2 karakter / Min 2 characters"),
    v.maxLength(32, "Maksimal 32 karakter / Max 32 characters")
  ),
})

type PlayerNameFormValues = v.InferInput<typeof PlayerNameSchema>

export function GameStartDialog(props: GameStartDialogProps) {
  const { locale } = useFrontendI18n()

  const theme = () => GAME_THEME_STYLES[props.gameId]

  const [form, { Form, Field }] = createForm<PlayerNameFormValues>({
    initialValues: {
      playerName: props.initialName ?? getSavedGamePlayerName(),
    },
    validate: valiForm(PlayerNameSchema),
  })

  createEffect(
    () => props.open,
    (isOpen) => {
      if (isOpen) {
        const seed = props.initialName?.trim() || getSavedGamePlayerName()
        setValues(form, { playerName: seed })
      }
    }
  )

  const handleSubmit: SubmitHandler<PlayerNameFormValues> = (values) => {
    const clean = saveGamePlayerName(values.playerName)
    props.onOpenChange(false)
    props.onConfirmStart(clean)
  }

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent
        class={[
          "relative overflow-hidden bg-slate-900/95 text-slate-100",
          theme().border,
        ].join(" ")}
      >
        <div
          class={`pointer-events-none absolute inset-0 bg-linear-to-br ${theme().glow}`}
        />

        <div class="relative">
          <DialogHeader class="items-center text-center">
            <div
              class={`mb-2 grid h-14 w-14 place-items-center rounded-2xl border text-3xl shadow-lg ${theme().iconBox}`}
            >
              {theme().icon}
            </div>
            <span
              class={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${theme().badgeClass}`}
            >
              {theme().badge}
            </span>
            <DialogTitle class="font-display mt-2 text-xl font-bold text-white">
              {props.gameTitle}
            </DialogTitle>
            <DialogDescription class="text-slate-300">
              {locale() === "id"
                ? "Masukkan nama pemain Anda sebelum permainan dimulai."
                : "Enter your player name before starting the game."}
            </DialogDescription>
          </DialogHeader>

          <Form onSubmit={handleSubmit} class="mt-4 space-y-5">
            <Field name="playerName">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label={locale() === "id" ? "Nama Pemain" : "Player Name"}
                  required
                  autofocus
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                  placeholder={
                    locale() === "id"
                      ? "Masukkan nama Anda..."
                      : "Enter your name..."
                  }
                  inputClass="bg-slate-950/70 border-white/15 text-white"
                />
              )}
            </Field>

            <DialogFooter class="sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => props.onOpenChange(false)}
                class="border-white/15 bg-white/5 text-white hover:bg-white/10"
              >
                {locale() === "id" ? "Batal" : "Cancel"}
              </Button>
              <Button type="submit" class={theme().buttonClass}>
                🚀 {locale() === "id" ? "Mulai Permainan" : "Start Game"}
              </Button>
            </DialogFooter>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
