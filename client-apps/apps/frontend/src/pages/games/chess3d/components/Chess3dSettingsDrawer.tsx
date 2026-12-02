import { For, Show } from "solid-js"
import { Link } from "@repo/libs"
import type { Language } from "@repo/libs/api"
import {
  generateOnlineRoomCode,
  type FirebasePlayer,
} from "../../../../lib/firebaseService.ts"
import type { BoardTheme3d, CameraPreset3d } from "./Chess3dBoard.tsx"

export type Chess3dGameMode = "ai" | "local" | "online"
export type Chess3dAiDifficulty = "easy" | "medium" | "hard"

export interface Chess3dSettingsDrawerProps {
  open: boolean
  onClose: () => void
  locale: Language
  mode: Chess3dGameMode
  onSelectMode: (mode: Chess3dGameMode) => void
  playerColor: "w" | "b"
  onSelectPlayerColor: (color: "w" | "b") => void
  aiDiff: Chess3dAiDifficulty
  onSelectAiDiff: (diff: Chess3dAiDifficulty) => void
  autoFlipLocal: boolean
  onToggleAutoFlipLocal: () => void
  playerNameInput: string
  onPlayerNameInput: (val: string) => void
  preferredColor: "w" | "b"
  onSelectPreferredColor: (color: "w" | "b") => void
  inputRoom: string
  onInputRoom: (val: string) => void
  onJoinOnlineRoom: (code: string) => void
  onlineError: string | null
  isOnlineConnected: boolean
  roomCode: string
  myOnlineColor: "w" | "b"
  onlinePlayers: FirebasePlayer[]
  onCopyRoomLink: () => void
  theme3d: BoardTheme3d
  onSelectTheme3d: (theme: BoardTheme3d) => void
  cameraPreset: CameraPreset3d
  onSelectCameraPreset: (preset: CameraPreset3d) => void
  onFlipBoard: () => void
  onResetCamera: () => void
}

export function Chess3dSettingsDrawer(props: Chess3dSettingsDrawerProps) {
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
          {/* Header */}
          <div class="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div class="flex items-center gap-2">
              <span class="text-lg">⚙️</span>
              <h2 class="font-display text-base font-bold text-white">
                {props.locale === "id" ? "Pengaturan Game" : "Game Settings"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => props.onClose()}
              class="grid h-8 w-8 cursor-pointer place-items-center rounded-xl border border-white/10 bg-white/5 text-xs text-white/70 transition hover:bg-white/15 hover:text-white"
              aria-label="Close settings"
            >
              ✕
            </button>
          </div>

          {/* Scrollable Body */}
          <div class="flex-1 space-y-5 overflow-y-auto p-5">
            {/* Game Mode */}
            <div>
              <h3 class="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                {props.locale === "id" ? "Mode Permainan" : "Game Mode"}
              </h3>
              <div class="mt-2.5 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => props.onSelectMode("ai")}
                  class={[
                    "cursor-pointer rounded-xl border px-2.5 py-2 text-center text-xs font-bold transition",
                    props.mode === "ai"
                      ? "border-accent bg-accent/20 text-white"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                  ]}
                >
                  🤖 VS AI
                </button>
                <button
                  type="button"
                  onClick={() => props.onSelectMode("local")}
                  class={[
                    "cursor-pointer rounded-xl border px-2.5 py-2 text-center text-xs font-bold transition",
                    props.mode === "local"
                      ? "border-accent bg-accent/20 text-white"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                  ]}
                >
                  👥 2P Local
                </button>
                <button
                  type="button"
                  onClick={() => props.onSelectMode("online")}
                  class={[
                    "cursor-pointer rounded-xl border px-2.5 py-2 text-center text-xs font-bold transition",
                    props.mode === "online"
                      ? "border-accent bg-accent/20 text-white"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                  ]}
                >
                  🌐 Online
                </button>
              </div>
            </div>

            {/* 2P Local Options */}
            <Show when={props.mode === "local"}>
              <div class="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => props.onToggleAutoFlipLocal()}
                  class={[
                    "w-full cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition",
                    props.autoFlipLocal
                      ? "border-violet-400 bg-violet-400/20 text-violet-200"
                      : "border-white/10 bg-white/5 text-white/70 hover:text-white",
                  ]}
                >
                  🎥{" "}
                  {props.locale === "id"
                    ? `Putar Kamera Otomatis per Giliran: ${props.autoFlipLocal ? "ON" : "OFF"}`
                    : `Auto-Rotate Camera per Turn: ${props.autoFlipLocal ? "ON" : "OFF"}`}
                </button>
              </div>
            </Show>

            {/* VS AI Options */}
            <Show when={props.mode === "ai"}>
              <div class="space-y-4 border-t border-white/10 pt-4">
                <div>
                  <label class="mb-1.5 block text-[11px] font-medium text-slate-400">
                    {props.locale === "id" ? "Bermain Sebagai:" : "Play As:"}
                  </label>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => props.onSelectPlayerColor("w")}
                      class={[
                        "cursor-pointer rounded-xl border py-2 text-center text-xs font-semibold transition",
                        props.playerColor === "w"
                          ? "border-amber-400 bg-amber-400/20 text-amber-300"
                          : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                      ]}
                    >
                      ♔ {props.locale === "id" ? "Putih (White)" : "White"}
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onSelectPlayerColor("b")}
                      class={[
                        "cursor-pointer rounded-xl border py-2 text-center text-xs font-semibold transition",
                        props.playerColor === "b"
                          ? "border-amber-400 bg-amber-400/20 text-amber-300"
                          : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                      ]}
                    >
                      ♚ {props.locale === "id" ? "Hitam (Black)" : "Black"}
                    </button>
                  </div>
                </div>

                <div>
                  <label class="mb-1.5 block text-[11px] font-medium text-slate-400">
                    {props.locale === "id"
                      ? "Tingkat Kesulitan Bot:"
                      : "Bot Difficulty:"}
                  </label>
                  <div class="grid grid-cols-3 gap-2">
                    <For
                      each={["easy", "medium", "hard"] as Chess3dAiDifficulty[]}
                    >
                      {(diff) => (
                        <button
                          type="button"
                          onClick={() => props.onSelectAiDiff(diff)}
                          class={[
                            "cursor-pointer rounded-xl border py-2 text-center text-xs font-semibold uppercase transition",
                            props.aiDiff === diff
                              ? "border-amber-400 bg-amber-400/20 text-amber-300"
                              : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                          ]}
                        >
                          {diff}
                        </button>
                      )}
                    </For>
                  </div>
                </div>
              </div>
            </Show>

            {/* Online Room Options */}
            <Show when={props.mode === "online"}>
              <div class="space-y-3 border-t border-white/10 pt-4">
                <div>
                  <label class="mb-1 block text-[11px] font-medium text-slate-400">
                    {props.locale === "id" ? "Nama Anda:" : "Your Name:"}
                  </label>
                  <input
                    type="text"
                    placeholder="Nama Anda"
                    value={props.playerNameInput}
                    onInput={(e) =>
                      props.onPlayerNameInput(e.currentTarget.value)
                    }
                    class="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label class="mb-1 block text-[11px] font-medium text-slate-400">
                    {props.locale === "id"
                      ? "Pilihan Bidak (Pemain 1):"
                      : "Preferred Piece Color (Player 1):"}
                  </label>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => props.onSelectPreferredColor("w")}
                      class={[
                        "cursor-pointer rounded-xl border py-2 text-center text-xs font-semibold transition",
                        props.preferredColor === "w"
                          ? "border-amber-400 bg-amber-400/20 text-amber-300"
                          : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                      ]}
                    >
                      ♔ {props.locale === "id" ? "Putih" : "White"}
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onSelectPreferredColor("b")}
                      class={[
                        "cursor-pointer rounded-xl border py-2 text-center text-xs font-semibold transition",
                        props.preferredColor === "b"
                          ? "border-amber-400 bg-amber-400/20 text-amber-300"
                          : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                      ]}
                    >
                      ♚ {props.locale === "id" ? "Hitam" : "Black"}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const code = generateOnlineRoomCode()
                    props.onInputRoom(code)
                    props.onJoinOnlineRoom(code)
                  }}
                  class="w-full cursor-pointer rounded-xl bg-linear-to-r from-violet-400 via-cyan-400 to-emerald-400 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:opacity-95"
                >
                  ✨{" "}
                  {props.locale === "id"
                    ? "Buat Room Baru"
                    : "Create New Room"}
                </button>

                <div class="flex items-center gap-2 text-[10px] text-white/40">
                  <div class="h-px flex-1 bg-white/10" />
                  <span>
                    {props.locale === "id"
                      ? "atau gabung kode room"
                      : "or join room code"}
                  </span>
                  <div class="h-px flex-1 bg-white/10" />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (props.inputRoom.trim()) {
                      props.onJoinOnlineRoom(props.inputRoom)
                    }
                  }}
                  class="flex items-center gap-2"
                >
                  <input
                    type="text"
                    maxlength={16}
                    placeholder={
                      props.locale === "id"
                        ? "Kode room (misal: CH3SS)"
                        : "Room code (e.g. CH3SS)"
                    }
                    value={props.inputRoom}
                    onInput={(e) =>
                      props.onInputRoom(e.currentTarget.value.toUpperCase())
                    }
                    class="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs font-bold tracking-wider text-white uppercase focus:border-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!props.inputRoom.trim()}
                    class="cursor-pointer rounded-xl bg-accent px-4 py-2 text-xs font-bold text-ink-950 transition hover:opacity-95 disabled:opacity-40"
                  >
                    {props.locale === "id" ? "Gabung" : "Join"}
                  </button>
                </form>

                <Show when={props.onlineError}>
                  {(err) => (
                    <div class="rounded-xl border border-rose-500/40 bg-rose-500/15 p-2.5 text-center text-xs font-semibold text-rose-300">
                      ⚠️ {err()}
                    </div>
                  )}
                </Show>

                <Show when={props.isOnlineConnected}>
                  <div class="space-y-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs font-semibold text-emerald-300">
                    <div class="flex items-center justify-between">
                      <span>
                        ✓ Room:{" "}
                        <span class="font-mono underline">{props.roomCode}</span>
                      </span>
                      <span class="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-200">
                        {props.onlinePlayers.length}/2 Players
                      </span>
                    </div>
                    <div class="text-[11px] text-white/80">
                      {props.locale === "id" ? "Bidak Anda:" : "Your Side:"}{" "}
                      <span class="font-bold text-amber-300">
                        {props.myOnlineColor === "w"
                          ? "♔ Putih (White)"
                          : "♚ Hitam (Black)"}
                      </span>
                    </div>
                    <div class="text-[11px] text-white/65">
                      {props.onlinePlayers
                        .map(
                          (p) =>
                            `${p.name} (${p.color === "w" ? "Putih" : "Hitam"})`,
                        )
                        .join(" vs ")}
                    </div>
                    <Show when={props.onlinePlayers.length < 2}>
                      <button
                        type="button"
                        onClick={() => props.onCopyRoomLink()}
                        class="w-full cursor-pointer rounded-lg border border-emerald-400/40 bg-emerald-500/20 py-1.5 text-center text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
                      >
                        🔗{" "}
                        {props.locale === "id"
                          ? "Salin Link Room"
                          : "Copy Room Link"}
                      </button>
                    </Show>
                  </div>
                </Show>
              </div>
            </Show>

            {/* 3D Board Theme & Camera */}
            <div class="space-y-3 border-t border-white/10 pt-4">
              <h3 class="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                {props.locale === "id"
                  ? "Tema Papan & Kamera 3D"
                  : "3D Theme & Camera"}
              </h3>

              <div class="grid grid-cols-3 gap-2">
                <For
                  each={[
                    { id: "royal" as const, label: "👑 Royal" },
                    { id: "classic" as const, label: "🪵 Wood" },
                    { id: "cyber" as const, label: "⚡ Cyber" },
                  ]}
                >
                  {(item) => (
                    <button
                      type="button"
                      onClick={() => props.onSelectTheme3d(item.id)}
                      class={[
                        "cursor-pointer rounded-xl border py-2 text-center text-xs font-semibold transition",
                        props.theme3d === item.id
                          ? "border-cyan-400 bg-cyan-400/20 text-cyan-200"
                          : "border-white/10 bg-white/5 text-white/65 hover:text-white",
                      ]}
                    >
                      {item.label}
                    </button>
                  )}
                </For>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => props.onSelectCameraPreset("perspective")}
                  class={[
                    "cursor-pointer rounded-xl border py-2 text-center text-xs font-semibold transition",
                    props.cameraPreset === "perspective"
                      ? "border-violet-400 bg-violet-400/20 text-violet-200"
                      : "border-white/10 bg-white/5 text-white/65 hover:text-white",
                  ]}
                >
                  🎥 3D Orbit
                </button>
                <button
                  type="button"
                  onClick={() => props.onSelectCameraPreset("top")}
                  class={[
                    "cursor-pointer rounded-xl border py-2 text-center text-xs font-semibold transition",
                    props.cameraPreset === "top"
                      ? "border-violet-400 bg-violet-400/20 text-violet-200"
                      : "border-white/10 bg-white/5 text-white/65 hover:text-white",
                  ]}
                >
                  📐 {props.locale === "id" ? "Tampak Atas" : "Top View"}
                </button>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => props.onFlipBoard()}
                  class="cursor-pointer rounded-xl border border-white/10 bg-white/5 py-2 text-center text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
                >
                  🔄 {props.locale === "id" ? "Balik Papan" : "Flip Board"}
                </button>
                <button
                  type="button"
                  onClick={() => props.onResetCamera()}
                  class="cursor-pointer rounded-xl border border-white/10 bg-white/5 py-2 text-center text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
                >
                  🧭 {props.locale === "id" ? "Reset Kamera" : "Reset Camera"}
                </button>
              </div>
            </div>
          </div>

          {/* Footer Shortcuts */}
          <div class="flex items-center justify-between gap-2 border-t border-white/10 px-5 py-3.5 text-xs">
            <Link
              href="/games/chess"
              class="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              ♟️ {props.locale === "id" ? "Mode 2D" : "2D Mode"}
            </Link>
            <Link
              href="/games"
              class="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              ← {props.locale === "id" ? "Keluar ke Arcade" : "Exit to Arcade"}
            </Link>
          </div>
        </aside>
      </div>
    </Show>
  )
}
