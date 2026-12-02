import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
} from "solid-js"
import { useRouter, type PortfolioResponse } from "@repo/libs"
import { errorNotify, notify } from "@repo/ui"
import { MetaSEO } from "../../../components/MetaSEO.tsx"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import {
  getOrCreateFirebasePlayerId,
  joinOrCreateFirebaseUnoRoom,
  loadFirebaseGameSession,
  saveFirebaseGameSession,
  subscribeFirebaseUnoRoom,
  updateFirebaseUnoRoom,
  type FirebaseUnoLobbyPlayer,
  type FirebaseUnoRoom,
} from "../../../lib/firebaseService.ts"
import {
  GameStartDialog,
  consumePendingGameAutoStart,
  getSavedGamePlayerName,
  saveGamePlayerName,
} from "../components/GameStartDialog.tsx"
import { UnoColorPicker } from "./components/UnoColorPicker.tsx"
import { UnoLiveChatPanel } from "./components/UnoLiveChatPanel.tsx"
import { UnoTable } from "./components/UnoTable.tsx"
import {
  callUno,
  catchUnoPenalty,
  chooseBotMove,
  createInitialUnoState,
  drawUnoCard,
  passUnoTurn,
  playUnoCard,
  type UnoBotDifficulty,
  type UnoCard,
  type UnoColor,
  type UnoGameState,
} from "./unoEngine.ts"

type UnoMode = "solo" | "online"

interface UnoSavedSession {
  mode: UnoMode
  botCount: number
  botDifficulty: UnoBotDifficulty
  stackingEnabled: boolean
  roomCode?: string
  state?: UnoGameState
}

interface GamesUnoPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

const BOT_NAMES = ["Nova Bot", "Atlas Bot", "Zephyr Bot"] as const

function playUnoSound(type: "card" | "draw" | "uno" | "win", muted: boolean) {
  if (muted || typeof window === "undefined") return
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    const now = ctx.currentTime
    if (type === "card") {
      osc.type = "triangle"
      osc.frequency.setValueAtTime(520, now)
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.08)
      gain.gain.setValueAtTime(0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
      osc.start(now)
      osc.stop(now + 0.09)
    } else if (type === "draw") {
      osc.type = "sine"
      osc.frequency.setValueAtTime(300, now)
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.09)
      gain.gain.setValueAtTime(0.1, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
      osc.start(now)
      osc.stop(now + 0.1)
    } else if (type === "uno") {
      osc.type = "sawtooth"
      osc.frequency.setValueAtTime(660, now)
      osc.frequency.setValueAtTime(880, now + 0.1)
      gain.gain.setValueAtTime(0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25)
      osc.start(now)
      osc.stop(now + 0.25)
    } else {
      osc.type = "triangle"
      osc.frequency.setValueAtTime(523.25, now)
      osc.frequency.setValueAtTime(659.25, now + 0.12)
      osc.frequency.setValueAtTime(783.99, now + 0.24)
      gain.gain.setValueAtTime(0.16, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45)
      osc.start(now)
      osc.stop(now + 0.45)
    }
  } catch {
    // ignore Web Audio failure
  }
}

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let out = ""
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export function GamesUnoPage(_props: GamesUnoPageProps) {
  const { locale } = useFrontendI18n()
  const router = useRouter()

  const myPlayerId = getOrCreateFirebasePlayerId()
  const [playerName, setPlayerName] = createSignal(
    getSavedGamePlayerName() || "Player",
  )
  const [hasStarted, setHasStarted] = createSignal(false)
  const [startDialogOpen, setStartDialogOpen] = createSignal(false)

  // Settings & Mode
  const [mode, setMode] = createSignal<UnoMode>("solo")
  const [botCount, setBotCount] = createSignal<number>(3)
  const [botDifficulty, setBotDifficulty] =
    createSignal<UnoBotDifficulty>("normal")
  const [stackingEnabled, setStackingEnabled] = createSignal<boolean>(true)
  const [soundMuted, setSoundMuted] = createSignal<boolean>(false)

  // Game State
  const buildSoloState = (
    name: string,
    bots: number,
    stacking: boolean,
    prevScores?: Record<string, number>,
  ): UnoGameState => {
    const participants: {
      id: string
      name: string
      isBot: boolean
      score?: number
    }[] = [
      {
        id: myPlayerId,
        name: name.trim() || "Player",
        isBot: false,
        score: prevScores?.[myPlayerId] ?? 0,
      },
    ]
    for (let i = 0; i < bots; i++) {
      const botId = `bot_${i + 1}`
      participants.push({
        id: botId,
        name: BOT_NAMES[i] ?? `Bot ${i + 1}`,
        isBot: true,
        score: prevScores?.[botId] ?? 0,
      })
    }
    return createInitialUnoState(participants, { stackingEnabled: stacking })
  }

  const [gameState, setGameState] = createSignal<UnoGameState>(
    buildSoloState(playerName(), botCount(), stackingEnabled()),
  )
  const [pendingWildCard, setPendingWildCard] = createSignal<UnoCard | null>(
    null,
  )

  // Online Multiplayer State
  const [roomCode, setRoomCode] = createSignal("")
  const [roomInput, setRoomInput] = createSignal("")
  const [roomHostId, setRoomHostId] = createSignal("")
  const [roomStatus, setRoomStatus] = createSignal<
    "waiting" | "playing" | "finished"
  >("waiting")
  const [lobbyPlayers, setLobbyPlayers] = createSignal<
    FirebaseUnoLobbyPlayer[]
  >([])
  const [onlineError, setOnlineError] = createSignal<string | null>(null)
  const [joiningRoom, setJoiningRoom] = createSignal(false)

  // UI Panels
  const [settingsOpen, setSettingsOpen] = createSignal(false)
  const [helpOpen, setHelpOpen] = createSignal(false)
  const [chatOpen, setChatOpen] = createSignal(false)
  const [unreadChatCount, setUnreadChatCount] = createSignal(0)
  const [isFullscreen, setIsFullscreen] = createSignal(false)

  let unsubscribeRoom: (() => void) | null = null
  let botTimer: ReturnType<typeof setTimeout> | null = null
  let isHydrating = false

  const persistSoloSession = (nextState: UnoGameState) => {
    if (isHydrating || mode() !== "solo") return
    void saveFirebaseGameSession<UnoSavedSession>("uno", {
      mode: "solo",
      botCount: botCount(),
      botDifficulty: botDifficulty(),
      stackingEnabled: stackingEnabled(),
      state: nextState,
    })
  }

  const syncOnlineState = (nextState: UnoGameState) => {
    const code = roomCode()
    if (mode() !== "online" || !code) return
    void updateFirebaseUnoRoom(code, {
      status: nextState.status,
      stackingEnabled: nextState.stackingEnabled,
      stateJson: JSON.stringify(nextState),
    })
  }

  const commitState = (nextState: UnoGameState) => {
    setGameState(nextState)
    if (nextState.status === "finished" && nextState.winnerId) {
      playUnoSound("win", soundMuted())
    }
    if (mode() === "online") {
      syncOnlineState(nextState)
    } else {
      persistSoloSession(nextState)
    }
  }

  const applyRoomSnapshot = (room: FirebaseUnoRoom) => {
    setRoomHostId(room.hostId)
    setRoomStatus(room.status)
    setStackingEnabled(room.stackingEnabled ?? true)

    const list = Object.values(room.players ?? {}).sort(
      (a, b) => a.joinedAt - b.joinedAt,
    )
    setLobbyPlayers(list)

    if (room.stateJson) {
      try {
        const parsed = JSON.parse(room.stateJson) as UnoGameState
        setGameState(parsed)
      } catch {
        // ignore invalid json
      }
    }
  }

  const leaveOnlineRoom = () => {
    if (unsubscribeRoom) {
      unsubscribeRoom()
      unsubscribeRoom = null
    }
    setRoomCode("")
    setRoomHostId("")
    setRoomStatus("waiting")
    setLobbyPlayers([])
    setOnlineError(null)
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      url.searchParams.delete("room")
      window.history.replaceState({}, "", url.toString())
    }
  }

  const connectToRoom = async (codeRaw: string) => {
    const clean = codeRaw.trim().toLowerCase()
    if (!clean) return
    setJoiningRoom(true)
    setOnlineError(null)

    try {
      const { room, error } = await joinOrCreateFirebaseUnoRoom(
        clean,
        myPlayerId,
        playerName(),
        stackingEnabled(),
      )
      if (error) {
        setOnlineError(error)
        return
      }

      if (unsubscribeRoom) {
        unsubscribeRoom()
        unsubscribeRoom = null
      }

      setMode("online")
      setRoomCode(clean)
      setRoomInput(clean.toUpperCase())
      applyRoomSnapshot(room)

      if (typeof window !== "undefined") {
        const url = new URL(window.location.href)
        url.searchParams.set("room", clean)
        window.history.replaceState({}, "", url.toString())
      }

      unsubscribeRoom = subscribeFirebaseUnoRoom(clean, (updated) => {
        applyRoomSnapshot(updated)
      })
    } catch {
      setOnlineError(
        locale() === "id"
          ? "Gagal terhubung ke room. Coba lagi."
          : "Failed to connect to room. Please try again.",
      )
    } finally {
      setJoiningRoom(false)
    }
  }

  const startOnlineMatch = (fillWithBots = false) => {
    const code = roomCode()
    if (!code) return
    const humans = lobbyPlayers()
    if (humans.length === 0) return

    const prevScores: Record<string, number> = {}
    for (const p of gameState().players) {
      prevScores[p.id] = p.score
    }

    const participants: {
      id: string
      name: string
      isBot: boolean
      score?: number
    }[] = humans.map((h) => ({
      id: h.id,
      name: h.name,
      isBot: false,
      score: prevScores[h.id] ?? 0,
    }))

    if (fillWithBots && participants.length < 4) {
      let idx = 0
      while (participants.length < 4) {
        const botId = `bot_online_${idx + 1}`
        participants.push({
          id: botId,
          name: BOT_NAMES[idx] ?? `Bot ${idx + 1}`,
          isBot: true,
          score: prevScores[botId] ?? 0,
        })
        idx += 1
      }
    }

    if (participants.length < 2) {
      errorNotify(
        locale() === "id"
          ? "Minimal 2 pemain untuk memulai, atau klik Mulai + Bot."
          : "Need at least 2 players, or click Start + Bots.",
      )
      return
    }

    const next = createInitialUnoState(participants, {
      stackingEnabled: stackingEnabled(),
    })
    setRoomStatus("playing")
    commitState(next)
  }

  const startNewSoloRound = (keepScores = true) => {
    const prevScores: Record<string, number> = {}
    if (keepScores) {
      for (const p of gameState().players) {
        prevScores[p.id] = p.score
      }
    }
    const next = buildSoloState(
      playerName(),
      botCount(),
      stackingEnabled(),
      prevScores,
    )
    setPendingWildCard(null)
    commitState(next)
  }

  // Player actions
  const handlePlayCard = (card: UnoCard) => {
    if (!hasStarted()) {
      setStartDialogOpen(true)
      return
    }
    if (card.color === "wild") {
      setPendingWildCard(card)
      return
    }
    playUnoSound("card", soundMuted())
    const next = playUnoCard(gameState(), myPlayerId, card.id)
    commitState(next)
  }

  const handleSelectWildColor = (color: UnoColor) => {
    const card = pendingWildCard()
    setPendingWildCard(null)
    if (!card) return
    playUnoSound("card", soundMuted())
    const next = playUnoCard(gameState(), myPlayerId, card.id, color)
    commitState(next)
  }

  const handleDrawCard = () => {
    if (!hasStarted()) {
      setStartDialogOpen(true)
      return
    }
    playUnoSound("draw", soundMuted())
    const next = drawUnoCard(gameState(), myPlayerId)
    commitState(next)
  }

  const handlePassTurn = () => {
    const next = passUnoTurn(gameState(), myPlayerId)
    commitState(next)
  }

  const handleShoutUno = () => {
    playUnoSound("uno", soundMuted())
    const next = callUno(gameState(), myPlayerId)
    commitState(next)
  }

  const handleCatchPlayer = (targetId: string) => {
    playUnoSound("uno", soundMuted())
    const next = catchUnoPenalty(gameState(), myPlayerId, targetId)
    commitState(next)
  }

  // Bot turn runner (solo mode OR host in online mode with bots)
  createEffect(
    () => [gameState(), mode(), roomHostId(), hasStarted()] as const,
    ([state, activeMode, hostId, started]) => {
      if (botTimer) {
        clearTimeout(botTimer)
        botTimer = null
      }
      if (!started || state.status !== "playing") return

      const current = state.players[state.currentPlayerIndex]
      if (!current || !current.isBot) return

      // In online mode, only the host drives bots to avoid race conditions
      if (activeMode === "online" && hostId !== myPlayerId) return

      botTimer = setTimeout(() => {
        const latest = gameState()
        const active = latest.players[latest.currentPlayerIndex]
        if (!active || active.id !== current.id || latest.status !== "playing") {
          return
        }

        const decision = chooseBotMove(latest, active.id, botDifficulty())
        if (decision.action === "play") {
          let working = latest
          if (decision.shoutUno) {
            working = callUno(working, active.id)
            playUnoSound("uno", soundMuted())
          } else {
            playUnoSound("card", soundMuted())
          }
          const next = playUnoCard(
            working,
            active.id,
            decision.cardId,
            decision.chosenColor,
          )
          commitState(next)
        } else if (decision.action === "draw") {
          playUnoSound("draw", soundMuted())
          const next = drawUnoCard(latest, active.id)
          commitState(next)
        } else {
          const next = passUnoTurn(latest, active.id)
          commitState(next)
        }
      }, 850)
    },
  )

  // Initial load: check saved player name, ?room= query, or saved solo session
  onSettled(() => {
    const savedName = getSavedGamePlayerName()
    const autoStart = consumePendingGameAutoStart("uno")
    if (savedName) {
      setPlayerName(savedName)
      setHasStarted(true)
    } else if (!autoStart) {
      setStartDialogOpen(true)
    }

    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null
    const urlRoom = params?.get("room")?.trim()

    if (urlRoom) {
      void connectToRoom(urlRoom)
    } else {
      isHydrating = true
      void loadFirebaseGameSession<UnoSavedSession>("uno")
        .then((saved) => {
          if (saved && saved.mode === "solo" && saved.state) {
            setBotCount(saved.botCount ?? 3)
            setBotDifficulty(saved.botDifficulty ?? "normal")
            setStackingEnabled(saved.stackingEnabled ?? true)
            setGameState(saved.state)
          }
        })
        .finally(() => {
          isHydrating = false
        })
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pendingWildCard()) setPendingWildCard(null)
        else if (settingsOpen()) setSettingsOpen(false)
        else if (helpOpen()) setHelpOpen(false)
        else if (chatOpen()) setChatOpen(false)
      }
    }
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }

    window.addEventListener("keydown", onKeyDown)
    document.addEventListener("fullscreenchange", onFullscreenChange)

    return () => {
      window.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("fullscreenchange", onFullscreenChange)
      if (unsubscribeRoom) unsubscribeRoom()
      if (botTimer) clearTimeout(botTimer)
    }
  })

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {})
    } else {
      void document.exitFullscreen?.().catch(() => {})
    }
  }

  const copyRoomInviteLink = () => {
    const code = roomCode()
    if (!code || typeof window === "undefined") return
    const url = `${window.location.origin}/games/uno?room=${encodeURIComponent(code)}`
    void navigator.clipboard
      ?.writeText(url)
      .then(() => {
        notify(
          locale() === "id"
            ? `Link room ${code.toUpperCase()} disalin!`
            : `Room ${code.toUpperCase()} invite link copied!`,
        )
      })
      .catch(() => {})
  }

  const chatChannelPath = createMemo(() =>
    mode() === "online" && roomCode()
      ? `uno_rooms/${roomCode()}/chat`
      : "game_chat/uno_global",
  )

  const chatChannelLabel = createMemo(() =>
    mode() === "online" && roomCode()
      ? `Room ${roomCode().toUpperCase()}`
      : locale() === "id"
        ? "Global UNO"
        : "Global UNO",
  )

  const winnerPlayer = createMemo(() => {
    const wId = gameState().winnerId
    if (!wId) return null
    return gameState().players.find((p) => p.id === wId) ?? null
  })

  const showOnlineLobby = createMemo(
    () =>
      mode() === "online" &&
      (!roomCode() || roomStatus() === "waiting"),
  )

  return (
    <div class="fixed inset-0 flex h-dvh w-screen overflow-hidden bg-slate-950 text-slate-100 select-none">
      <MetaSEO
        title={
          locale() === "id"
            ? "UNO Arena — Main UNO Online & VS Bot"
            : "UNO Arena — Play UNO Online & VS Bots"
        }
        description="Mainkan Game UNO 2–4 pemain secara fullscreen: Solo VS AI Bot atau Online Multiplayer real-time dengan Firebase Realtime Database dan Live Chat."
      />

      {/* Left Main UNO Arena */}
      <div class="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-[radial-gradient(ellipse_at_center,#172038_0%,#090d1a_68%,#04060d_100%)]">
        {/* Top Floating HUD */}
        <header class="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3 py-3 sm:px-5">
          {/* Left HUD: Back + Mode Pill */}
          <div class="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.navigate("/games")}
              title={locale() === "id" ? "Kembali ke Games" : "Back to Games"}
              class="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-white/12 bg-slate-900/80 text-sm font-bold text-white/80 shadow-lg backdrop-blur-md transition hover:border-white/25 hover:bg-slate-800 hover:text-white"
            >
              ←
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              class="flex cursor-pointer items-center gap-2 rounded-xl border border-white/12 bg-slate-900/80 px-3 py-1.5 shadow-lg backdrop-blur-md transition hover:border-amber-400/40 hover:bg-slate-800/90"
            >
              <span class="rounded-md bg-linear-to-r from-rose-500 via-amber-400 to-sky-500 px-1.5 py-0.5 font-display text-[11px] font-black text-slate-950">
                UNO
              </span>
              <span class="text-xs font-semibold text-white">
                {mode() === "online"
                  ? roomCode()
                    ? `Room ${roomCode().toUpperCase()}`
                    : "Online Lobby"
                  : `VS ${botCount()} Bot`}
              </span>
              <Show when={stackingEnabled()}>
                <span class="hidden rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-rose-300 sm:inline">
                  +2/+4 STACK
                </span>
              </Show>
            </button>
          </div>

          {/* Right HUD: Help, Settings, Fullscreen, Live Chat */}
          <div class="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              title={locale() === "id" ? "Cara Bermain UNO" : "How to Play UNO"}
              class="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-white/12 bg-slate-900/80 text-sm font-bold text-white/80 shadow-lg backdrop-blur-md transition hover:border-white/25 hover:bg-slate-800 hover:text-white"
            >
              ?
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title={locale() === "id" ? "Pengaturan & Mode" : "Settings & Mode"}
              class="grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-white/12 bg-slate-900/80 text-sm text-white/80 shadow-lg backdrop-blur-md transition hover:border-white/25 hover:bg-slate-800 hover:text-white"
            >
              ⚙️
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={
                isFullscreen()
                  ? locale() === "id"
                    ? "Keluar Fullscreen"
                    : "Exit Fullscreen"
                  : "Fullscreen"
              }
              class="hidden h-9 w-9 cursor-pointer place-items-center rounded-xl border border-white/12 bg-slate-900/80 text-sm text-white/80 shadow-lg backdrop-blur-md transition hover:border-white/25 hover:bg-slate-800 hover:text-white sm:grid"
            >
              {isFullscreen() ? "⤢" : "⛶"}
            </button>

            <button
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              title="Live Chat"
              class={[
                "relative flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-bold shadow-lg backdrop-blur-md transition",
                chatOpen()
                  ? "border-amber-400/60 bg-amber-400/20 text-amber-200"
                  : "border-white/12 bg-slate-900/80 text-white/85 hover:border-white/25 hover:bg-slate-800",
              ]}
            >
              <span>💬</span>
              <span class="hidden sm:inline">Chat</span>
              <Show when={unreadChatCount() > 0 && !chatOpen()}>
                <span class="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-extrabold text-white shadow">
                  {unreadChatCount() > 99 ? "99+" : unreadChatCount()}
                </span>
              </Show>
            </button>
          </div>
        </header>

        {/* Main Table or Online Lobby */}
        <Show
          when={!showOnlineLobby()}
          fallback={
            <div class="relative z-10 flex h-full w-full items-center justify-center p-4 pt-16">
              <div class="w-full max-w-md rounded-3xl border border-white/15 bg-slate-900/85 p-6 shadow-2xl backdrop-blur-xl">
                <div class="flex items-center justify-between">
                  <div>
                    <span class="font-mono text-[10px] tracking-[0.2em] text-amber-300 uppercase">
                      ONLINE REALTIME MULTIPLAYER
                    </span>
                    <h2 class="font-display mt-1 text-2xl font-bold text-white">
                      {locale() === "id"
                        ? "Lobby UNO Online"
                        : "UNO Online Lobby"}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      leaveOnlineRoom()
                      setMode("solo")
                    }}
                    class="cursor-pointer rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
                  >
                    {locale() === "id" ? "Ke Solo" : "Back to Solo"}
                  </button>
                </div>

                <Show
                  when={roomCode()}
                  fallback={
                    <div class="mt-5 space-y-4">
                      <button
                        type="button"
                        disabled={joiningRoom()}
                        onClick={() => void connectToRoom(generateRoomCode())}
                        class="w-full cursor-pointer rounded-2xl bg-linear-to-r from-rose-500 via-amber-400 to-sky-500 py-3 font-display text-sm font-black text-slate-950 shadow-lg transition hover:opacity-95 disabled:opacity-50"
                      >
                        ✨{" "}
                        {locale() === "id"
                          ? "Buat Room Baru"
                          : "Create New Room"}
                      </button>

                      <div class="flex items-center gap-2 text-[11px] text-white/40">
                        <div class="h-px flex-1 bg-white/10" />
                        <span>
                          {locale() === "id"
                            ? "atau gabung kode room"
                            : "or join room code"}
                        </span>
                        <div class="h-px flex-1 bg-white/10" />
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          void connectToRoom(roomInput())
                        }}
                        class="flex gap-2"
                      >
                        <input
                          type="text"
                          maxlength={16}
                          value={roomInput()}
                          onInput={(e) =>
                            setRoomInput(e.currentTarget.value.toUpperCase())
                          }
                          placeholder={
                            locale() === "id"
                              ? "Kode room (misal: UNO99)"
                              : "Room code (e.g. UNO99)"
                          }
                          class="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 font-mono text-sm font-bold tracking-wider text-white uppercase placeholder-white/35 focus:border-amber-400 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!roomInput().trim() || joiningRoom()}
                          class="cursor-pointer rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/25 disabled:opacity-40"
                        >
                          {locale() === "id" ? "Gabung" : "Join"}
                        </button>
                      </form>

                      <Show when={onlineError()}>
                        {(err) => (
                          <p class="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                            {err()}
                          </p>
                        )}
                      </Show>
                    </div>
                  }
                >
                  <div class="mt-5 space-y-4">
                    <div class="flex items-center justify-between rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3">
                      <div>
                        <div class="font-mono text-[10px] text-amber-200/75 uppercase">
                          {locale() === "id" ? "Kode Room" : "Room Code"}
                        </div>
                        <div class="font-mono text-xl font-black tracking-widest text-amber-300">
                          {roomCode().toUpperCase()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={copyRoomInviteLink}
                        class="cursor-pointer rounded-xl border border-amber-300/40 bg-amber-400/20 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-400/30"
                      >
                        📋 {locale() === "id" ? "Salin Link" : "Copy Link"}
                      </button>
                    </div>

                    <div>
                      <div class="mb-2 flex items-center justify-between text-xs text-white/65">
                        <span>
                          {locale() === "id"
                            ? "Pemain di Room"
                            : "Players in Room"}
                        </span>
                        <span class="font-mono">{lobbyPlayers().length}/4</span>
                      </div>
                      <div class="space-y-2">
                        <For each={lobbyPlayers()}>
                          {(p) => (
                            <div class="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
                              <div class="flex items-center gap-2">
                                <span>👤</span>
                                <span class="text-sm font-semibold text-white">
                                  {p.name}
                                  {p.id === myPlayerId
                                    ? locale() === "id"
                                      ? " (Anda)"
                                      : " (You)"
                                    : ""}
                                </span>
                              </div>
                              <Show when={p.id === roomHostId()}>
                                <span class="rounded-full bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                                  HOST
                                </span>
                              </Show>
                            </div>
                          )}
                        </For>
                      </div>
                    </div>

                    <Show
                      when={roomHostId() === myPlayerId}
                      fallback={
                        <div class="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-center text-xs text-white/70">
                          ⏳{" "}
                          {locale() === "id"
                            ? "Menunggu Host memulai pertandingan..."
                            : "Waiting for Host to start the match..."}
                        </div>
                      }
                    >
                      <div class="grid gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          disabled={lobbyPlayers().length < 2}
                          onClick={() => startOnlineMatch(false)}
                          class="cursor-pointer rounded-xl bg-linear-to-r from-emerald-400 to-cyan-400 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:opacity-95 disabled:opacity-40"
                        >
                          ▶{" "}
                          {locale() === "id"
                            ? `Mulai (${lobbyPlayers().length}P)`
                            : `Start (${lobbyPlayers().length}P)`}
                        </button>
                        <button
                          type="button"
                          onClick={() => startOnlineMatch(true)}
                          class="cursor-pointer rounded-xl border border-amber-400/40 bg-amber-400/15 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25"
                        >
                          🤖{" "}
                          {locale() === "id"
                            ? "Mulai + Isi Bot"
                            : "Start + Fill Bots"}
                        </button>
                      </div>
                    </Show>

                    <button
                      type="button"
                      onClick={leaveOnlineRoom}
                      class="w-full cursor-pointer rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-semibold text-white/65 transition hover:bg-white/10 hover:text-white"
                    >
                      {locale() === "id" ? "Keluar Room" : "Leave Room"}
                    </button>
                  </div>
                </Show>
              </div>
            </div>
          }
        >
          <UnoTable
            state={gameState()}
            myPlayerId={myPlayerId}
            locale={locale()}
            onPlayCard={handlePlayCard}
            onDrawCard={handleDrawCard}
            onPassTurn={handlePassTurn}
            onShoutUno={handleShoutUno}
            onCatchPlayer={handleCatchPlayer}
          />
        </Show>
      </div>

      {/* Right Split-Screen Live Chat (macOS Genie Effect, unblurred) */}
      <UnoLiveChatPanel
        open={chatOpen()}
        onClose={() => setChatOpen(false)}
        locale={locale()}
        channelPath={chatChannelPath()}
        channelLabel={chatChannelLabel()}
        myPlayerId={myPlayerId}
        myPlayerName={playerName()}
        onUnreadCountChange={(count) => setUnreadChatCount(count)}
      />

      {/* Wild Card Color Picker */}
      <UnoColorPicker
        open={Boolean(pendingWildCard())}
        locale={locale()}
        onSelect={handleSelectWildColor}
        onCancel={() => setPendingWildCard(null)}
      />

      {/* Settings Drawer */}
      <Show when={settingsOpen()}>
        <div
          class="fixed inset-0 z-50 flex justify-end bg-slate-950/65 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSettingsOpen(false)
          }}
        >
          <div class="flex h-full w-full max-w-sm flex-col border-l border-white/15 bg-slate-950/96 p-5 shadow-2xl">
            <div class="flex items-center justify-between border-b border-white/10 pb-3.5">
              <h2 class="font-display text-lg font-bold text-white">
                ⚙️{" "}
                {locale() === "id" ? "Pengaturan UNO" : "UNO Settings"}
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                class="grid h-8 w-8 cursor-pointer place-items-center rounded-xl border border-white/10 bg-white/5 text-xs font-bold text-white/75 hover:bg-white/15"
              >
                ✕
              </button>
            </div>

            <div class="chat-scrollbar flex-1 space-y-5 overflow-y-auto py-4">
              {/* Game Mode */}
              <div>
                <div class="mb-2 font-mono text-[10px] tracking-wider text-white/55 uppercase">
                  {locale() === "id" ? "Mode Permainan" : "Game Mode"}
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      leaveOnlineRoom()
                      setMode("solo")
                      startNewSoloRound(true)
                      setSettingsOpen(false)
                    }}
                    class={[
                      "cursor-pointer rounded-xl border py-2.5 text-xs font-bold transition",
                      mode() === "solo"
                        ? "border-amber-400/60 bg-amber-400/20 text-amber-200"
                        : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10",
                    ]}
                  >
                    🤖 Solo VS Bot
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("online")
                      setSettingsOpen(false)
                    }}
                    class={[
                      "cursor-pointer rounded-xl border py-2.5 text-xs font-bold transition",
                      mode() === "online"
                        ? "border-cyan-400/60 bg-cyan-400/20 text-cyan-200"
                        : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10",
                    ]}
                  >
                    🌐 Online Room
                  </button>
                </div>
              </div>

              {/* Bot Count (Solo) */}
              <Show when={mode() === "solo"}>
                <div>
                  <div class="mb-2 font-mono text-[10px] tracking-wider text-white/55 uppercase">
                    {locale() === "id" ? "Jumlah Lawan Bot" : "Bot Opponents"}
                  </div>
                  <div class="grid grid-cols-3 gap-2">
                    <For each={[1, 2, 3]}>
                      {(count) => (
                        <button
                          type="button"
                          onClick={() => {
                            setBotCount(count)
                            startNewSoloRound(false)
                          }}
                          class={[
                            "cursor-pointer rounded-xl border py-2 text-xs font-bold transition",
                            botCount() === count
                              ? "border-rose-400/60 bg-rose-500/20 text-rose-200"
                              : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10",
                          ]}
                        >
                          {count + 1}P ({count} Bot)
                        </button>
                      )}
                    </For>
                  </div>
                </div>

                {/* Bot Difficulty */}
                <div>
                  <div class="mb-2 font-mono text-[10px] tracking-wider text-white/55 uppercase">
                    {locale() === "id"
                      ? "Tingkat Kesulitan Bot"
                      : "Bot Difficulty"}
                  </div>
                  <div class="grid grid-cols-3 gap-2">
                    <For each={["easy", "normal", "hard"] as const}>
                      {(diff) => (
                        <button
                          type="button"
                          onClick={() => setBotDifficulty(diff)}
                          class={[
                            "cursor-pointer rounded-xl border py-2 text-xs font-bold capitalize transition",
                            botDifficulty() === diff
                              ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200"
                              : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10",
                          ]}
                        >
                          {diff}
                        </button>
                      )}
                    </For>
                  </div>
                </div>
              </Show>

              {/* Stacking Toggle */}
              <div class="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <div>
                  <div class="text-xs font-bold text-white">
                    {locale() === "id"
                      ? "Tumpuk Kartu +2 / +4"
                      : "Stack +2 / +4 Cards"}
                  </div>
                  <div class="text-[11px] text-white/50">
                    {locale() === "id"
                      ? "Balas +2 dengan +2/+4 untuk menumpuk penalti"
                      : "Counter +2 with +2/+4 to stack draw penalties"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !stackingEnabled()
                    setStackingEnabled(nextVal)
                    setGameState((prev) => ({
                      ...prev,
                      stackingEnabled: nextVal,
                    }))
                  }}
                  class={[
                    "h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition",
                    stackingEnabled() ? "bg-emerald-500" : "bg-white/20",
                  ]}
                >
                  <div
                    class={[
                      "h-5 w-5 rounded-full bg-white shadow transition-transform",
                      stackingEnabled() ? "translate-x-5" : "translate-x-0",
                    ]}
                  />
                </button>
              </div>

              {/* Sound Toggle */}
              <div class="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <div>
                  <div class="text-xs font-bold text-white">
                    {locale() === "id" ? "Efek Suara" : "Sound Effects"}
                  </div>
                  <div class="text-[11px] text-white/50">
                    {locale() === "id"
                      ? "Suara kartu, tarik deck, dan teriakan UNO"
                      : "Card play, draw, and UNO shout audio"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSoundMuted((v) => !v)}
                  class={[
                    "h-6 w-11 shrink-0 cursor-pointer rounded-full p-0.5 transition",
                    !soundMuted() ? "bg-amber-400" : "bg-white/20",
                  ]}
                >
                  <div
                    class={[
                      "h-5 w-5 rounded-full bg-white shadow transition-transform",
                      !soundMuted() ? "translate-x-5" : "translate-x-0",
                    ]}
                  />
                </button>
              </div>

              {/* Actions */}
              <div class="space-y-2 pt-2">
                <Show when={mode() === "solo"}>
                  <button
                    type="button"
                    onClick={() => {
                      startNewSoloRound(true)
                      setSettingsOpen(false)
                    }}
                    class="w-full cursor-pointer rounded-xl bg-linear-to-r from-rose-500 to-amber-400 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:opacity-95"
                  >
                    🔄{" "}
                    {locale() === "id" ? "Ronde Baru" : "Deal New Round"}
                  </button>
                </Show>

                <Show when={mode() === "online" && roomCode()}>
                  <button
                    type="button"
                    onClick={copyRoomInviteLink}
                    class="w-full cursor-pointer rounded-xl border border-amber-400/35 bg-amber-400/15 py-2.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400/25"
                  >
                    📋{" "}
                    {locale() === "id"
                      ? `Salin Link Room (${roomCode().toUpperCase()})`
                      : `Copy Room Link (${roomCode().toUpperCase()})`}
                  </button>
                </Show>
              </div>
            </div>
          </div>
        </div>
      </Show>

      {/* How to Play Modal */}
      <Show when={helpOpen()}>
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHelpOpen(false)
          }}
        >
          <div class="w-full max-w-lg rounded-3xl border border-white/15 bg-slate-900/95 p-6 shadow-2xl">
            <div class="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 class="font-display text-xl font-bold text-white">
                🃏{" "}
                {locale() === "id" ? "Cara Bermain UNO" : "How to Play UNO"}
              </h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                class="grid h-8 w-8 cursor-pointer place-items-center rounded-xl border border-white/10 bg-white/5 text-xs font-bold text-white/75 hover:bg-white/15"
              >
                ✕
              </button>
            </div>

            <div class="mt-4 space-y-3 text-xs leading-relaxed text-white/80">
              <p>
                {locale() === "id"
                  ? "1. Setiap pemain mendapat 7 kartu. Tujuan permainan adalah menjadi yang pertama menghabiskan semua kartu di tangan."
                  : "1. Each player starts with 7 cards. Be the first player to play all cards from your hand."}
              </p>
              <p>
                {locale() === "id"
                  ? "2. Pada giliranmu, mainkan kartu yang cocok warna atau angka/simbolnya dengan kartu teratas di meja (kartu yang valid otomatis menyala & terangkat)."
                  : "2. On your turn, play a card matching the color or number/symbol of the top discard card (playable cards glow and lift automatically)."}
              </p>
              <p>
                {locale() === "id"
                  ? "3. Kartu Aksi: ⊘ Skip melewati pemain berikutnya, ⇄ Reverse membalik arah putaran, +2 memaksa tarik 2 kartu, Wild mengubah warna aktif, dan Wild +4 mengubah warna sekaligus memaksa tarik 4 kartu."
                  : "3. Action Cards: ⊘ Skip skips the next player, ⇄ Reverse flips direction, +2 forces drawing 2, Wild changes active color, and Wild +4 changes color and forces drawing 4."}
              </p>
              <p>
                {locale() === "id"
                  ? "4. Saat tersisa 1–2 kartu, klik tombol 🔥 UNO! sebelum lawan menekan tombol 🚨 Tangkap UNO (+2)."
                  : "4. When down to 1–2 cards, press 🔥 UNO! before an opponent hits 🚨 Catch UNO (+2)."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              class="mt-5 w-full cursor-pointer rounded-xl bg-linear-to-r from-rose-500 to-amber-400 py-2.5 text-xs font-extrabold text-slate-950"
            >
              {locale() === "id" ? "Mengerti, Ayo Main!" : "Got it, Let's Play!"}
            </button>
          </div>
        </div>
      </Show>

      {/* Victory Modal */}
      <Show when={gameState().status === "finished" && winnerPlayer()}>
        {(winner) => (
          <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
            <div class="w-full max-w-md rounded-3xl border border-amber-400/35 bg-slate-900/95 p-6 text-center shadow-2xl">
              <div class="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-amber-400/40 bg-amber-400/15 text-3xl">
                🏆
              </div>
              <div class="font-mono text-[10px] tracking-[0.22em] text-amber-300 uppercase">
                {locale() === "id" ? "RONDE SELESAI" : "ROUND COMPLETE"}
              </div>
              <h2 class="font-display mt-1 text-2xl font-black text-white">
                {winner().id === myPlayerId
                  ? locale() === "id"
                    ? "Selamat, Anda Menang! 🎉"
                    : "Congratulations, You Win! 🎉"
                  : locale() === "id"
                    ? `${winner().name} Menang!`
                    : `${winner().name} Wins!`}
              </h2>

              <div class="mt-4 space-y-1.5 text-left">
                <For
                  each={[...gameState().players].sort(
                    (a, b) => b.score - a.score,
                  )}
                >
                  {(p, i) => (
                    <div class="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs">
                      <div class="flex items-center gap-2">
                        <span class="font-mono text-white/45">#{i() + 1}</span>
                        <span class="font-semibold text-white">
                          {p.name}
                          {p.id === myPlayerId
                            ? locale() === "id"
                              ? " (Anda)"
                              : " (You)"
                            : ""}
                        </span>
                      </div>
                      <span class="font-mono font-bold text-amber-300">
                        {p.score} pts
                      </span>
                    </div>
                  )}
                </For>
              </div>

              <div class="mt-5 flex gap-2">
                <Show
                  when={
                    mode() === "solo" ||
                    (mode() === "online" && roomHostId() === myPlayerId)
                  }
                  fallback={
                    <div class="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs text-white/70">
                      {locale() === "id"
                        ? "Menunggu Host memulai ronde berikutnya..."
                        : "Waiting for Host to start next round..."}
                    </div>
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (mode() === "online") {
                        const hasBots = gameState().players.some((p) => p.isBot)
                        startOnlineMatch(hasBots)
                      } else {
                        startNewSoloRound(true)
                      }
                    }}
                    class="flex-1 cursor-pointer rounded-xl bg-linear-to-r from-rose-500 via-amber-400 to-sky-500 py-2.5 font-display text-sm font-black text-slate-950 shadow-lg transition hover:opacity-95"
                  >
                    🔄 {locale() === "id" ? "Main Lagi" : "Play Again"}
                  </button>
                </Show>
              </div>
            </div>
          </div>
        )}
      </Show>

      {/* Player Name Start Dialog */}
      <GameStartDialog
        open={startDialogOpen()}
        onOpenChange={setStartDialogOpen}
        gameId="uno"
        gameTitle={locale() === "id" ? "UNO Arena" : "UNO Arena"}
        initialName={playerName()}
        onConfirmStart={(name) => {
          const clean = saveGamePlayerName(name) || "Player"
          setPlayerName(clean)
          setHasStarted(true)
          setStartDialogOpen(false)
          setGameState((prev) => ({
            ...prev,
            players: prev.players.map((p) =>
              p.id === myPlayerId ? { ...p, name: clean } : p,
            ),
          }))
        }}
      />
    </div>
  )
}

export default GamesUnoPage
