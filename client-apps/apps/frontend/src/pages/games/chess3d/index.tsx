import { Show, createEffect, createMemo, createSignal, onCleanup, onSettled } from "solid-js"
import type { PieceSymbol, Square } from "chess.js"
import { Link, type PortfolioResponse } from "@repo/libs"
import { Button } from "@repo/ui"
import { MetaSEO } from "../../../components/MetaSEO.tsx"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import {
  Chess3dBoard,
  type BoardTheme3d,
  type CameraPreset3d,
} from "./components/Chess3dBoard.tsx"
import { Chess3dHistoryDrawer } from "./components/Chess3dHistoryDrawer.tsx"
import { Chess3dLiveChatPanel } from "./components/Chess3dLiveChatPanel.tsx"
import { Chess3dSettingsDrawer } from "./components/Chess3dSettingsDrawer.tsx"
import { FreeChessGame } from "./freeChessEngine.ts"
import {
  getOrCreateFirebasePlayerId,
  loadFirebaseGameSession,
  registerFirebaseChessPlayer,
  saveFirebaseGameSession,
  subscribeFirebaseChessRoom,
  updateFirebaseChessRoom,
  type FirebasePlayer,
} from "../../../lib/firebaseService.ts"

interface Chess3dSavedSession {
  mode: GameMode
  aiDiff: AiDifficulty
  playerColor: "w" | "b"
  timeControl: number
  fen: string
  history?: string[]
  movesJson?: string
  lastMove?: { from: Square; to: Square } | null
  whiteTime: number
  blackTime: number
  whiteScore: number
  blackScore: number
  theme3d?: BoardTheme3d
  cameraPreset?: CameraPreset3d
  roomCode?: string
}
import { GameHowToPlaySection } from "../components/GameHowToPlaySection.tsx"
import {
  GameStartDialog,
  consumePendingGameAutoStart,
  getSavedGamePlayerName,
} from "../components/GameStartDialog.tsx"

interface GamesChess3dPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

type GameMode = "ai" | "local" | "online"
type AiDifficulty = "easy" | "medium" | "hard"

function FireworksCanvas(props: { active: boolean }) {
  let canvasRef!: HTMLCanvasElement

  createEffect(
    () => props.active,
    (active) => {
      if (!active || !canvasRef) return

      const canvas = canvasRef
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      let animationFrameId: number
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight

      interface Particle {
        x: number
        y: number
        vx: number
        vy: number
        color: string
        alpha: number
        decay: number
        radius: number
      }

      interface Firework {
        x: number
        y: number
        targetY: number
        vy: number
        color: string
        exploded: boolean
      }

      const particles: Particle[] = []
      const fireworks: Firework[] = []
      const colors = [
        "#ff0055",
        "#00ffcc",
        "#ffcc00",
        "#ff3399",
        "#33ff55",
        "#0099ff",
        "#ffffff",
        "#f59e0b",
        "#ec4899",
      ]

      function createFirework() {
        const x = Math.random() * (canvas.width - 200) + 100
        const targetY = Math.random() * (canvas.height * 0.45) + 50
        const color = colors[Math.floor(Math.random() * colors.length)]!
        fireworks.push({
          x,
          y: canvas.height,
          targetY,
          vy: -(Math.random() * 4 + 11),
          color,
          exploded: false,
        })
      }

      function explode(x: number, y: number, color: string) {
        const particleCount = 80
        for (let i = 0; i < particleCount; i++) {
          const angle = Math.random() * Math.PI * 2
          const speed = Math.random() * 8 + 2
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            alpha: 1,
            decay: Math.random() * 0.015 + 0.01,
            radius: Math.random() * 3 + 2,
          })
        }
      }

      createFirework()
      createFirework()

      const launchTimer = setInterval(() => {
        if (Math.random() > 0.2) createFirework()
      }, 350)

      function loop() {
        ctx!.fillStyle = "rgba(2, 6, 23, 0.2)"
        ctx!.fillRect(0, 0, canvas.width, canvas.height)

        for (let i = fireworks.length - 1; i >= 0; i--) {
          const fw = fireworks[i]!
          fw.y += fw.vy
          if (fw.y <= fw.targetY && !fw.exploded) {
            fw.exploded = true
            explode(fw.x, fw.y, fw.color)
            fireworks.splice(i, 1)
          } else {
            ctx!.beginPath()
            ctx!.arc(fw.x, fw.y, 3, 0, Math.PI * 2)
            ctx!.fillStyle = fw.color
            ctx!.fill()
          }
        }

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i]!
          p.x += p.vx
          p.y += p.vy
          p.vy += 0.12
          p.alpha -= p.decay

          if (p.alpha <= 0) {
            particles.splice(i, 1)
          } else {
            ctx!.save()
            ctx!.globalAlpha = p.alpha
            ctx!.beginPath()
            ctx!.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
            ctx!.fillStyle = p.color
            ctx!.shadowBlur = 10
            ctx!.shadowColor = p.color
            ctx!.fill()
            ctx!.restore()
          }
        }

        animationFrameId = requestAnimationFrame(loop)
      }

      loop()

      onCleanup(() => {
        clearInterval(launchTimer)
        cancelAnimationFrame(animationFrameId)
      })
    }
  )

  return (
    <canvas
      ref={(el) => {
        canvasRef = el
      }}
      class={`fixed inset-0 z-50 pointer-events-none ${!props.active ? "hidden" : ""}`}
    />
  )
}

function playSound(type: "move" | "capture" | "check" | "gameover") {
  if (typeof window === "undefined") return
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.connect(gain)
    gain.connect(ctx.destination)

    const now = ctx.currentTime

    if (type === "move") {
      osc.type = "sine"
      osc.frequency.setValueAtTime(320, now)
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.08)
      gain.gain.setValueAtTime(0.15, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.08)
      osc.start(now)
      osc.stop(now + 0.08)
    } else if (type === "capture") {
      osc.type = "triangle"
      osc.frequency.setValueAtTime(150, now)
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.12)
      gain.gain.setValueAtTime(0.25, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.12)
      osc.start(now)
      osc.stop(now + 0.12)
    } else if (type === "check") {
      osc.type = "square"
      osc.frequency.setValueAtTime(600, now)
      osc.frequency.setValueAtTime(850, now + 0.1)
      gain.gain.setValueAtTime(0.12, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.25)
      osc.start(now)
      osc.stop(now + 0.25)
    } else if (type === "gameover") {
      osc.type = "sine"
      osc.frequency.setValueAtTime(400, now)
      osc.frequency.linearRampToValueAtTime(200, now + 0.4)
      gain.gain.setValueAtTime(0.2, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.4)
      osc.start(now)
      osc.stop(now + 0.4)
    }
  } catch {
    // AudioContext restricted
  }
}

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
}

export function GamesChess3dPage(_props: GamesChess3dPageProps) {
  const { locale } = useFrontendI18n()
  const game = new FreeChessGame()

  // Core chess signals
  const [fen, setFen] = createSignal(game.fen())
  const [mode, setMode] = createSignal<GameMode>("ai")
  const [aiDiff, setAiDiff] = createSignal<AiDifficulty>("medium")
  const [playerColor, setPlayerColor] = createSignal<"w" | "b">("w")
  const [selectedSquare, setSelectedSquare] = createSignal<Square | null>(null)
  const [possibleMoves, setPossibleMoves] = createSignal<Square[]>([])
  const [lastMove, setLastMove] = createSignal<{ from: Square; to: Square } | null>(null)
  const [history, setHistory] = createSignal<string[]>([])
  const [gameStatus, setGameStatus] = createSignal<string>("")
  const [isGameOver, setIsGameOver] = createSignal(false)
  const [isAiThinking, setIsAiThinking] = createSignal(false)

  // 3D Scene controls
  const [theme3d, setTheme3d] = createSignal<BoardTheme3d>("royal")
  const [cameraPreset, setCameraPreset] = createSignal<CameraPreset3d>("perspective")
  const [cameraFlipped, setCameraFlipped] = createSignal(false)
  const [autoFlipLocal, setAutoFlipLocal] = createSignal(false)
  const [resetCameraTrigger, setResetCameraTrigger] = createSignal(0)
  const [isFullscreen, setIsFullscreen] = createSignal(false)
  const [activePanel, setActivePanel] = createSignal<
    "none" | "settings" | "history" | "guide"
  >("none")
  const [chatOpen, setChatOpen] = createSignal(false)
  const [unreadChatCount, setUnreadChatCount] = createSignal(0)
  let arenaContainerRef!: HTMLDivElement

  const toggleFullscreen = async () => {
    if (typeof document === "undefined" || !arenaContainerRef) return
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen()
      } catch {
        // ignore
      }
      setIsFullscreen(false)
      return
    }
    if (isFullscreen()) {
      setIsFullscreen(false)
      return
    }
    try {
      const el = arenaContainerRef as HTMLDivElement & {
        webkitRequestFullscreen?: () => Promise<void> | void
      }
      if (el.requestFullscreen) {
        await el.requestFullscreen()
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen()
      }
      setIsFullscreen(true)
    } catch {
      // Fallback to CSS fixed fullscreen
      setIsFullscreen(true)
    }
  }

  // Score & Celebration
  const [whiteScore, setWhiteScore] = createSignal(0)
  const [blackScore, setBlackScore] = createSignal(0)
  let whiteScoreRef = 0
  let blackScoreRef = 0
  let lastMoveRef: { from: Square; to: Square } | null = null
  let pendingRoomScoreSync = false

  const updateWhiteScore = (val: number) => {
    whiteScoreRef = val
    setWhiteScore(val)
  }
  const updateBlackScore = (val: number) => {
    blackScoreRef = val
    setBlackScore(val)
  }
  const updateLastMove = (mv: { from: Square; to: Square } | null) => {
    lastMoveRef = mv
    setLastMove(mv)
  }

  const [showFireworks, setShowFireworks] = createSignal(false)
  const [playAgainOpen, setPlayAgainOpen] = createSignal(false)
  const [victoryTitle, setVictoryTitle] = createSignal("")
  let victoryDialogTimer: ReturnType<typeof setTimeout> | null = null

  // Online Multiplayer
  const [roomCode, setRoomCode] = createSignal("")
  const [inputRoom, setInputRoom] = createSignal("")
  const [myPlayerId, setMyPlayerId] = createSignal("")
  const [playerName, setPlayerName] = createSignal(getSavedGamePlayerName())
  const [hasStarted, setHasStarted] = createSignal(false)
  const [startDialogOpen, setStartDialogOpen] = createSignal(false)
  const [playerNameInput, setPlayerNameInput] = createSignal(
    getSavedGamePlayerName()
  )
  const [preferredColor, setPreferredColor] = createSignal<"w" | "b">("w")
  const [myOnlineColor, setMyOnlineColor] = createSignal<"w" | "b">("w")
  const [isOnlineConnected, setIsOnlineConnected] = createSignal(false)
  const [onlineError, setOnlineError] = createSignal<string | null>(null)
  const [onlinePlayers, setOnlinePlayers] = createSignal<FirebasePlayer[]>([])
  let unsubscribeFirebase: (() => void) | null = null
  let isHydratingSession = false

  // Untimed mode
  const [timeControl, setTimeControl] = createSignal<number>(0)
  const [, setWhiteTime] = createSignal<number>(0)
  const [, setBlackTime] = createSignal<number>(0)
  const timerInterval: ReturnType<typeof setInterval> | null = null

  const persistChess3dSession = (
    overrideMode?: GameMode,
    overrideColor?: "w" | "b",
    overrideDiff?: AiDifficulty,
  ) => {
    if (isHydratingSession) return
    const activeMode = overrideMode ?? mode()
    void saveFirebaseGameSession<Chess3dSavedSession>("chess3d", {
      mode: activeMode,
      aiDiff: overrideDiff ?? aiDiff(),
      playerColor: overrideColor ?? playerColor(),
      timeControl: 0,
      fen: game.fen(),
      history: game.history(),
      movesJson: JSON.stringify(game.getMoveInputs()),
      lastMove: lastMoveRef,
      whiteTime: 0,
      blackTime: 0,
      whiteScore: activeMode === "online" ? 0 : whiteScoreRef,
      blackScore: activeMode === "online" ? 0 : blackScoreRef,
      theme3d: theme3d(),
      cameraPreset: cameraPreset(),
      roomCode: roomCode(),
    })
  }

  const triggerVictory = (winnerColor: "w" | "b") => {
    let newWhiteScore = whiteScoreRef
    let newBlackScore = blackScoreRef

    if (winnerColor === "w") {
      newWhiteScore += 1
      updateWhiteScore(newWhiteScore)
    } else {
      newBlackScore += 1
      updateBlackScore(newBlackScore)
    }

    let myColor: "w" | "b" = myOnlineColor()
    const myPlayerInList = onlinePlayers().find((p) => p.id === myPlayerId())
    if (myPlayerInList) {
      myColor = myPlayerInList.color
    }

    const isPlayerVictory =
      mode() === "local" ||
      (mode() === "ai" && winnerColor === playerColor()) ||
      (mode() === "online" && winnerColor === myColor)

    if (isPlayerVictory) {
      setShowFireworks(true)
      setTimeout(() => setShowFireworks(false), 7000)
    }

    if (mode() === "online" && roomCode()) {
      pendingRoomScoreSync = true
      void updateFirebaseChessRoom(
        roomCode(),
        {
          fen: game.fen(),
          history: game.history(),
          movesJson: JSON.stringify(game.getMoveInputs()),
          lastMove: lastMoveRef,
          whiteScore: newWhiteScore,
          blackScore: newBlackScore,
          winnerColor,
          isGameOver: true,
        },
        "chess3d_rooms"
      ).finally(() => {
        pendingRoomScoreSync = false
      })
    }

    persistChess3dSession()

    if (isPlayerVictory) {
      if (mode() === "local") {
        setVictoryTitle(
          locale() === "id"
            ? winnerColor === "w"
              ? "Selamat, Putih Menang! 🎉"
              : "Selamat, Hitam Menang! 🎉"
            : winnerColor === "w"
              ? "Congratulations, White Wins! 🎉"
              : "Congratulations, Black Wins! 🎉"
        )
      } else {
        setVictoryTitle(
          locale() === "id"
            ? "Selamat, Anda Menang! 🎉"
            : "Congratulations, You Won! 🎉"
        )
      }
    } else {
      setVictoryTitle(
        locale() === "id"
          ? "Sayang sekali, kamu kalah 💔"
          : "Sorry, you lost 💔"
      )
    }

    if (victoryDialogTimer) clearTimeout(victoryDialogTimer)
    victoryDialogTimer = setTimeout(() => {
      setPlayAgainOpen(true)
    }, 450)
  }

  // Clock timer disabled (untimed mode)
  const startTimer = () => {
    if (timerInterval) clearInterval(timerInterval)
    return
  }

  onCleanup(() => {
    if (timerInterval) clearInterval(timerInterval)
    if (victoryDialogTimer) clearTimeout(victoryDialogTimer)
    if (unsubscribeFirebase) unsubscribeFirebase()
  })

  const materialAdvantage = () => {
    let w = 0
    let b = 0
    for (const row of game.board()) {
      for (const cell of row) {
        if (cell) {
          const val = PIECE_VALUES[cell.type]
          if (cell.color === "w") w += val
          else b += val
        }
      }
    }
    return w - b
  }

  const checkedKingSquare = createMemo<Square | null>(() => {
    fen()
    const turn = game.turn()
    if (game.isKingInCheck(turn)) return game.findKingSquare(turn)
    const other = turn === "w" ? "b" : "w"
    if (game.isKingInCheck(other)) return game.findKingSquare(other)
    return null
  })

  const activeTurn = createMemo<"w" | "b">(() => {
    fen()
    return game.turn()
  })

  const cameraOrientation = createMemo<"w" | "b">(() => {
    let base: "w" | "b" = playerColor()
    if (mode() === "local" && autoFlipLocal()) {
      base = activeTurn()
    }
    if (cameraFlipped()) {
      return base === "w" ? "b" : "w"
    }
    return base
  })

  const updateStatus = (isFromFirebaseRestore?: boolean) => {
    setFen(game.fen())
    setHistory(game.history())

    if (game.isCheckmate()) {
      if (!isGameOver()) {
        setIsGameOver(true)
        const winnerColor: "w" | "b" = game.turn() === "w" ? "b" : "w"
        const winnerName =
          winnerColor === "w"
            ? locale() === "id"
              ? "Putih"
              : "White"
            : locale() === "id"
              ? "Hitam"
              : "Black"
        setGameStatus(
          locale() === "id"
            ? `SKAKMAT! ${winnerName} Menang! 🎉`
            : `CHECKMATE! ${winnerName} Wins! 🎉`
        )
        playSound("gameover")
        if (!isFromFirebaseRestore) {
          triggerVictory(winnerColor)
        }
      }
      return
    }

    const winnerColor = game.kingCapturedWinner()
    if (winnerColor) {
      if (!isGameOver()) {
        setIsGameOver(true)
        const winnerName =
          winnerColor === "w"
            ? locale() === "id"
              ? "Putih"
              : "White"
            : locale() === "id"
              ? "Hitam"
              : "Black"
        setGameStatus(
          locale() === "id"
            ? `Raja Tertangkap! ${winnerName} Menang! 🎉`
            : `King Captured! ${winnerName} Wins! 🎉`
        )
        playSound("gameover")
        if (!isFromFirebaseRestore) {
          triggerVictory(winnerColor)
        }
      }
      return
    }

    if (game.isDraw()) {
      setIsGameOver(true)
      if (game.isInsufficientMaterial()) {
        setGameStatus(
          locale() === "id"
            ? "Remis! (Kekurangan Bidak)"
            : "Draw! (Insufficient Material)"
        )
      } else {
        setGameStatus(locale() === "id" ? "Remis!" : "Draw!")
      }
      playSound("gameover")
      return
    }

    if (game.inCheck()) {
      setGameStatus(locale() === "id" ? "SKAK! Jaga Raja Anda!" : "CHECK! Guard Your King!")
      playSound("check")
      return
    }

    setIsGameOver(false)
    setGameStatus("")
  }

  const restoreBoard3dState = (
    targetFen: string,
    savedHistory?: string[],
    movesJson?: string,
    savedLastMove?: { from: Square; to: Square } | null,
  ) => {
    let replayed = false
    if (movesJson) {
      try {
        const parsed = JSON.parse(movesJson) as {
          from: Square
          to: Square
          promotion?: PieceSymbol
        }[]
        if (Array.isArray(parsed) && parsed.length > 0) {
          replayed = game.replayMoveInputs(parsed) && game.fen() === targetFen
        }
      } catch {
        replayed = false
      }
    }
    if (!replayed) {
      game.load(targetFen, savedHistory)
    }
    updateLastMove(savedLastMove ?? null)
    updateStatus(true)
  }

  const makeAiMove = () => {
    if (game.isGameOver()) return
    setIsAiThinking(true)

    setTimeout(() => {
      const aiColor = game.turn()
      const moves = game.moves({ verbose: true })
      if (moves.length === 0) {
        setIsAiThinking(false)
        return
      }

      const kingCapture = moves.find((m) => m.captured === "k")
      let selectedMove = kingCapture ?? moves[0]!

      if (!kingCapture) {
        if (aiDiff() === "easy") {
          const safeMoves = moves.filter((m) => {
            game.move(m)
            const safe = !game.isKingInCheck(aiColor)
            game.undo()
            return safe
          })
          const pool = safeMoves.length > 0 ? safeMoves : moves
          selectedMove = pool[Math.floor(Math.random() * pool.length)]!
        } else {
          let bestScore = -999999
          for (const m of moves) {
            game.move(m)
            let score =
              aiColor === "w"
                ? materialAdvantage() * 10
                : -materialAdvantage() * 10
            if (m.captured) score += PIECE_VALUES[m.captured] * 12
            if (game.isKingInCheck(aiColor)) score -= 50000
            if (game.isCheckmate()) score += 80000
            else if (game.inCheck()) score += 6
            game.undo()

            score += Math.random() * (aiDiff() === "medium" ? 3 : 1)

            if (score > bestScore) {
              bestScore = score
              selectedMove = m
            }
          }
        }
      }

      const moveRes = game.move(selectedMove)
      setIsAiThinking(false)

      if (moveRes) {
        updateLastMove({ from: moveRes.from, to: moveRes.to })
        if (moveRes.captured) playSound("capture")
        else playSound("move")
        updateStatus()
        persistChess3dSession()
      }
    }, 350)
  }

  const resetGame = (opts?: {
    nextMode?: GameMode
    nextColor?: "w" | "b"
    nextDiff?: AiDifficulty
    resetScores?: boolean
  }) => {
    const activeMode = opts?.nextMode ?? mode()
    const activeColor = opts?.nextColor ?? playerColor()
    if (opts?.resetScores) {
      updateWhiteScore(0)
      updateBlackScore(0)
    }
    if (victoryDialogTimer) {
      clearTimeout(victoryDialogTimer)
      victoryDialogTimer = null
    }
    setPlayAgainOpen(false)
    game.reset()
    setSelectedSquare(null)
    setPossibleMoves([])
    updateLastMove(null)
    setIsGameOver(false)
    setGameStatus("")
    setWhiteTime(timeControl())
    setBlackTime(timeControl())
    updateStatus()
    startTimer()

    if (activeMode === "online" && roomCode()) {
      void updateFirebaseChessRoom(
        roomCode(),
        {
          fen: game.fen(),
          history: [],
          movesJson: "[]",
          lastMove: null,
          whiteScore: whiteScoreRef,
          blackScore: blackScoreRef,
          isGameOver: false,
          winnerColor: null,
        },
        "chess3d_rooms"
      )
    }
    persistChess3dSession(activeMode, activeColor, opts?.nextDiff)

    if (activeMode === "ai" && activeColor === "b") {
      makeAiMove()
    }
  }

  const handleSquareClick = (sq: Square) => {
    if (!hasStarted()) {
      setStartDialogOpen(true)
      return
    }
    if (isGameOver() || isAiThinking()) return
    if (mode() === "ai" && game.turn() !== playerColor()) return
    if (mode() === "online" && game.turn() !== myOnlineColor()) return

    const selected = selectedSquare()

    if (selected) {
      if (selected === sq) {
        setSelectedSquare(null)
        setPossibleMoves([])
        return
      }

      const moves = game.moves({ square: selected, verbose: true })
      const validMove = moves.find((m) => m.to === sq)

      if (validMove) {
        const moveRes = game.move({
          from: selected,
          to: sq,
          promotion: "q",
        })

        if (moveRes) {
          updateLastMove({ from: moveRes.from, to: moveRes.to })
          setSelectedSquare(null)
          setPossibleMoves([])

          if (moveRes.captured) playSound("capture")
          else playSound("move")

          updateStatus()

          if (mode() === "online" && roomCode() && !game.isGameOver()) {
            void updateFirebaseChessRoom(
              roomCode(),
              {
                fen: game.fen(),
                history: game.history(),
                movesJson: JSON.stringify(game.getMoveInputs()),
                lastMove: lastMoveRef,
                whiteScore: whiteScoreRef,
                blackScore: blackScoreRef,
              },
              "chess3d_rooms",
            )
          }
          persistChess3dSession()

          if (mode() === "ai" && !game.isGameOver()) {
            makeAiMove()
          }
          return
        }
      }
    }

    const piece = game.get(sq)
    if (piece && piece.color === game.turn()) {
      if (mode() === "online" && piece.color !== myOnlineColor()) return
      setSelectedSquare(sq)
      const moves = game.moves({ square: sq, verbose: true })
      setPossibleMoves(moves.map((m) => m.to))
    } else {
      setSelectedSquare(null)
      setPossibleMoves([])
    }
  }

  const joinOnlineRoom = async (codeToJoin: string) => {
    if (!codeToJoin.trim()) return
    const cleanCode = codeToJoin.trim().toLowerCase()
    setRoomCode(cleanCode)
    setOnlineError(null)

    try {
      const urlObj = new URL(window.location.href)
      urlObj.searchParams.set("room", cleanCode)
      window.history.pushState({}, "", urlObj.toString())
    } catch {
      // fallback
    }

    let myId = myPlayerId()
    if (!myId) {
      myId = getOrCreateFirebasePlayerId()
      setMyPlayerId(myId)
    }

    const desiredName =
      playerNameInput().trim() || getSavedGamePlayerName() || "Player"

    const { assignedColor, uniqueName, room } =
      await registerFirebaseChessPlayer(
        cleanCode,
        myId,
        desiredName,
        preferredColor(),
        "chess3d_rooms",
      )

    setMyOnlineColor(assignedColor)
    setPlayerColor(assignedColor)
    setPlayerNameInput(uniqueName)
    setIsOnlineConnected(true)

    if (room) {
      if (room.players) {
        setOnlinePlayers(Object.values(room.players))
      }
      if (typeof room.whiteScore === "number") updateWhiteScore(room.whiteScore)
      if (typeof room.blackScore === "number") updateBlackScore(room.blackScore)
      if (room.fen) {
        restoreBoard3dState(
          room.fen,
          room.history,
          room.movesJson,
          room.lastMove
            ? {
                from: room.lastMove.from as Square,
                to: room.lastMove.to as Square,
              }
            : null,
        )
      }
    }

    startTimer()
    persistChess3dSession("online", assignedColor)

    if (unsubscribeFirebase) unsubscribeFirebase()
    unsubscribeFirebase = subscribeFirebaseChessRoom(
      cleanCode,
      (roomData) => {
        if (roomData.players) {
          const playersList = Object.values(roomData.players)
          setOnlinePlayers(playersList)
          const meInRoom = playersList.find((p) => p.id === myPlayerId())
          if (meInRoom) {
            setMyOnlineColor(meInRoom.color)
            setPlayerColor(meInRoom.color)
          }
        }
        if (!pendingRoomScoreSync) {
          if (typeof roomData.whiteScore === "number") {
            updateWhiteScore(roomData.whiteScore)
          }
          if (typeof roomData.blackScore === "number") {
            updateBlackScore(roomData.blackScore)
          }
        }
        if (roomData.fen && roomData.fen !== game.fen()) {
          restoreBoard3dState(
            roomData.fen,
            roomData.history,
            roomData.movesJson,
            roomData.lastMove
              ? {
                  from: roomData.lastMove.from as Square,
                  to: roomData.lastMove.to as Square,
                }
              : null,
          )
          playSound("move")
        }
        if (roomData.isGameOver && roomData.winnerColor) {
          setIsGameOver(true)
          const wColor = roomData.winnerColor
          const winnerLabel =
            wColor === "w"
              ? locale() === "id"
                ? "Putih"
                : "White"
              : locale() === "id"
                ? "Hitam"
                : "Black"
          const isCaptured = game.kingCapturedWinner() !== null
          setGameStatus(
            locale() === "id"
              ? isCaptured
                ? `Raja Tertangkap! ${winnerLabel} Menang! 🎉`
                : `SKAKMAT! ${winnerLabel} Menang! 🎉`
              : isCaptured
                ? `King Captured! ${winnerLabel} Wins! 🎉`
                : `CHECKMATE! ${winnerLabel} Wins! 🎉`
          )

          let myColor: "w" | "b" = myOnlineColor()
          const playersList = roomData.players
            ? Object.values(roomData.players)
            : onlinePlayers()
          const myPlayerInList = playersList.find((p) => p.id === myPlayerId())
          if (myPlayerInList) {
            myColor = myPlayerInList.color
          }

          const isPlayerVictory =
            mode() === "local" ||
            (mode() === "ai" && wColor === playerColor()) ||
            (mode() === "online" && wColor === myColor)

          if (isPlayerVictory) {
            if (mode() === "local") {
              setVictoryTitle(
                locale() === "id"
                  ? wColor === "w"
                    ? "Selamat, Putih Menang! 🎉"
                    : "Selamat, Hitam Menang! 🎉"
                  : wColor === "w"
                    ? "Congratulations, White Wins! 🎉"
                    : "Congratulations, Black Wins! 🎉"
              )
            } else {
              setVictoryTitle(
                locale() === "id"
                  ? "Selamat, Anda Menang! 🎉"
                  : "Congratulations, You Won! 🎉"
              )
            }
          } else {
            setVictoryTitle(
              locale() === "id"
                ? "Sayang sekali, kamu kalah 💔"
                : "Sorry, you lost 💔"
            )
          }
          setPlayAgainOpen(true)
        } else if (roomData.isGameOver === false) {
          setIsGameOver(false)
          setPlayAgainOpen(false)
        }
      },
      "chess3d_rooms",
    )
  }

  const whitePlayerName = () => {
    if (mode() === "online") {
      const p = onlinePlayers().find((x) => x.color === "w")
      return p ? `${p.name} (White)` : "Menunggu Pemain Putih..."
    }
    if (mode() === "ai") {
      return playerColor() === "w"
        ? `${playerName() || (locale() === "id" ? "Anda" : "You")} (White)`
        : `Bot Computer (${aiDiff().toUpperCase()})`
    }
    return `${playerName() || "Player 1"} (White)`
  }

  const blackPlayerName = () => {
    if (mode() === "online") {
      const p = onlinePlayers().find((x) => x.color === "b")
      return p ? `${p.name} (Black)` : "Menunggu Pemain Hitam..."
    }
    if (mode() === "ai") {
      return playerColor() === "b"
        ? `${playerName() || (locale() === "id" ? "Anda" : "You")} (Black)`
        : `Bot Computer (${aiDiff().toUpperCase()})`
    }
    return "Player 2 (Black)"
  }

  let hasRestoredSession = false

  onSettled(() => {
    const autoStart = consumePendingGameAutoStart("chess3d")
    const saved = getSavedGamePlayerName()
    let roomParam: string | null = null
    try {
      const params = new URLSearchParams(window.location.search)
      roomParam = params.get("room")
    } catch {
      // fallback
    }

    setMyPlayerId(getOrCreateFirebasePlayerId())

    void (async () => {
      isHydratingSession = true
      const session =
        await loadFirebaseGameSession<Chess3dSavedSession>("chess3d")
      const targetRoom =
        roomParam ||
        (session?.mode === "online" && session.roomCode ? session.roomCode : null)

      if (session) {
        hasRestoredSession = true
        const restoredMode: GameMode = targetRoom ? "online" : session.mode
        const restoredColor: "w" | "b" = session.playerColor ?? "w"
        setMode(restoredMode)
        setAiDiff(session.aiDiff ?? "medium")
        setPlayerColor(restoredColor)
        setTimeControl(session.timeControl ?? 300)
        setWhiteTime(session.whiteTime ?? session.timeControl ?? 300)
        setBlackTime(session.blackTime ?? session.timeControl ?? 300)
        if (session.theme3d) setTheme3d(session.theme3d)
        if (session.cameraPreset) setCameraPreset(session.cameraPreset)
        if (!targetRoom) {
          updateWhiteScore(session.whiteScore ?? 0)
          updateBlackScore(session.blackScore ?? 0)
          if (session.fen) {
            restoreBoard3dState(
              session.fen,
              session.history,
              session.movesJson,
              session.lastMove,
            )
          }
        } else {
          updateWhiteScore(0)
          updateBlackScore(0)
        }
        isHydratingSession = false

        if ((autoStart || saved) && saved) {
          setPlayerName(saved)
          setPlayerNameInput(saved)
          setHasStarted(true)
          if (targetRoom) {
            setMode("online")
            setInputRoom(targetRoom)
            await joinOnlineRoom(targetRoom)
          } else if (
            !game.isGameOver() &&
            restoredMode === "ai" &&
            game.turn() !== restoredColor
          ) {
            startTimer()
            makeAiMove()
          } else {
            startTimer()
          }
        } else {
          if (targetRoom) {
            setMode("online")
            setInputRoom(targetRoom)
          }
          setStartDialogOpen(true)
        }
      } else {
        updateStatus()
        isHydratingSession = false

        if ((autoStart || saved) && saved) {
          setPlayerName(saved)
          setPlayerNameInput(saved)
          setHasStarted(true)
          if (targetRoom) {
            setMode("online")
            setInputRoom(targetRoom)
            await joinOnlineRoom(targetRoom)
          } else {
            resetGame()
          }
        } else {
          if (targetRoom) {
            setMode("online")
            setInputRoom(targetRoom)
          }
          setStartDialogOpen(true)
        }
      }
    })()

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activePanel() !== "none") {
          setActivePanel("none")
          return
        }
        if (chatOpen()) {
          setChatOpen(false)
          return
        }
        if (isFullscreen() && !document.fullscreenElement) {
          setIsFullscreen(false)
        }
      }
    }
    document.addEventListener("fullscreenchange", onFullscreenChange)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange)
      window.removeEventListener("keydown", onKeyDown)
    }
  })

  const handleCopyRoomLink = () => {
    const link = `${window.location.origin}/games/chess3d?room=${roomCode()}`
    navigator.clipboard.writeText(link)
    alert(
      locale() === "id"
        ? "Link room disalin! Bagikan ke lawan."
        : "Room link copied! Share with opponent.",
    )
  }

  const handleUndo = () => {
    if (history().length > 0 && !isGameOver()) {
      game.undo()
      if (mode() === "ai") game.undo()
      setSelectedSquare(null)
      setPossibleMoves([])
      updateLastMove(null)
      updateStatus()
      persistChess3dSession()
    }
  }

  const isTopPlayerTurn = () =>
    cameraOrientation() === "w" ? activeTurn() === "b" : activeTurn() === "w"

  const isBottomPlayerTurn = () =>
    cameraOrientation() === "w" ? activeTurn() === "w" : activeTurn() === "b"

  const chatChannelPath = createMemo(() =>
    mode() === "online" && roomCode()
      ? `chess3d_rooms/${roomCode()}/chat`
      : "game_chat/chess3d_global",
  )

  const chatChannelLabel = createMemo(() =>
    mode() === "online" && roomCode()
      ? `Room ${roomCode()}`
      : locale() === "id"
        ? "Lobby Catur 3D"
        : "3D Chess Lobby",
  )

  return (
    <div
      ref={(el) => {
        arenaContainerRef = el
      }}
      style={{
        background:
          "radial-gradient(ellipse at 50% 52%, #58585e 0%, #323237 54%, #141417 100%)",
      }}
      class="fixed inset-0 flex h-dvh w-screen overflow-hidden select-none text-slate-100"
    >
      <MetaSEO
        title={
          locale() === "id"
            ? "Game Catur 3D (Babylon.js) vs AI & Online"
            : "3D Chess Arena (Babylon.js) vs AI & Online"
        }
        description="Main catur 3D interaktif berbasis Babylon.js WebGL — Kamera orbit 360°, bayangan real-time, tanding lawan AI, 2P lokal, atau online multiplayer Firebase Realtime Database."
      />

      {/* Left Split Pane: Unblurred 3D Chess Arena + Floating HUD */}
      <div class="relative h-full min-w-0 flex-1 overflow-hidden">
        {/* Full-Viewport 3D Babylon.js Canvas */}
        <div class="absolute inset-0 h-full w-full">
          <Chess3dBoard
            fen={fen()}
            selectedSquare={selectedSquare()}
            possibleMoves={possibleMoves()}
            lastMove={lastMove()}
            checkedKingSquare={checkedKingSquare()}
            cameraOrientation={cameraOrientation()}
            cameraPreset={cameraPreset()}
            theme={theme3d()}
            resetCameraTrigger={resetCameraTrigger()}
            onSquareClick={handleSquareClick}
          />
        </div>

        {/* Victory Fireworks */}
        <FireworksCanvas active={showFireworks()} />

        {/* Floating In-Game HUD Overlay */}
        <div class="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
        {/* Top Row: Exit + Opponent Pill | Center Status | In-Game Menu Icons */}
        <div class="flex items-start justify-between gap-2">
          {/* Top-Left: Back to Arcade + Opponent Capsule */}
          <div class="pointer-events-auto flex items-center gap-2">
            <Link
              href="/games"
              title={
                locale() === "id"
                  ? "Kembali ke Arcade Games"
                  : "Back to Arcade Games"
              }
              class="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/15 bg-slate-950/70 text-sm font-bold text-white/80 shadow-xl backdrop-blur-md transition hover:bg-slate-800/90 hover:text-white"
            >
              ←
            </Link>

            <div
              class={[
                "flex items-center gap-2.5 rounded-2xl border bg-slate-950/70 px-3 py-2 shadow-xl backdrop-blur-md transition",
                isTopPlayerTurn()
                  ? "border-amber-400/55 ring-1 ring-amber-400/30"
                  : "border-white/15",
              ]}
            >
              <div class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-800/90 text-base">
                {mode() === "ai" ? "🤖" : "👤"}
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="max-w-[130px] truncate text-xs font-bold text-white sm:max-w-[180px]">
                    {cameraOrientation() === "w"
                      ? blackPlayerName()
                      : whitePlayerName()}
                  </span>
                  <span class="rounded-full bg-amber-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                    {locale() === "id" ? "Skor" : "Score"}:{" "}
                    {cameraOrientation() === "w" ? blackScore() : whiteScore()}
                  </span>
                </div>
                <div class="flex items-center gap-1.5 text-[10px] text-white/60">
                  <span
                    class={[
                      "inline-block h-1.5 w-1.5 rounded-full",
                      isTopPlayerTurn()
                        ? "animate-pulse bg-emerald-400"
                        : "bg-white/25",
                    ]}
                  />
                  <span>
                    {isTopPlayerTurn()
                      ? isAiThinking()
                        ? locale() === "id"
                          ? "AI Berpikir..."
                          : "AI Thinking..."
                        : locale() === "id"
                          ? "Giliran Lawan"
                          : "Opponent Turn"
                      : locale() === "id"
                        ? "Menunggu..."
                        : "Waiting..."}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Top-Center: Dynamic Status & Online Room Pill (Desktop) */}
          <div class="pointer-events-auto hidden flex-col items-center gap-1.5 md:flex">
            <Show when={gameStatus()}>
              <div class="animate-pulse rounded-2xl border border-amber-400/50 bg-slate-950/80 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-xl backdrop-blur-md">
                {gameStatus()}
              </div>
            </Show>
            <Show when={mode() === "online" && roomCode()}>
              <div class="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-slate-950/75 px-3 py-1 text-[11px] text-emerald-300 shadow-lg backdrop-blur-md">
                <span>
                  🟢 Room: <strong class="font-mono">{roomCode()}</strong> (
                  {onlinePlayers().length}/2)
                </span>
                <Show when={onlinePlayers().length < 2}>
                  <button
                    type="button"
                    onClick={handleCopyRoomLink}
                    class="cursor-pointer rounded-md border border-emerald-400/40 bg-emerald-500/20 px-2 py-0.5 font-semibold transition hover:bg-emerald-500/30"
                  >
                    🔗 {locale() === "id" ? "Salin" : "Copy"}
                  </button>
                </Show>
              </div>
            </Show>
          </div>

          {/* Top-Right: In-Game Utility Menu Buttons */}
          <div class="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setActivePanel((p) => (p === "history" ? "none" : "history"))
              }
              title={locale() === "id" ? "Riwayat Langkah" : "Move History"}
              class={[
                "flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl border px-2.5 text-xs font-semibold shadow-xl backdrop-blur-md transition sm:px-3",
                activePanel() === "history"
                  ? "border-cyan-400 bg-cyan-500/25 text-cyan-200"
                  : "border-white/15 bg-slate-950/70 text-white/85 hover:bg-slate-800/90 hover:text-white",
              ]}
            >
              <span>📜</span>
              <Show when={history().length > 0}>
                <span class="rounded-full bg-white/15 px-1.5 py-0.5 font-mono text-[10px]">
                  {history().length}
                </span>
              </Show>
            </button>

            <button
              type="button"
              onClick={() =>
                setActivePanel((p) => (p === "guide" ? "none" : "guide"))
              }
              title={locale() === "id" ? "Cara Bermain" : "How to Play"}
              class={[
                "grid h-10 w-10 cursor-pointer place-items-center rounded-2xl border text-sm shadow-xl backdrop-blur-md transition",
                activePanel() === "guide"
                  ? "border-cyan-400 bg-cyan-500/25 text-cyan-200"
                  : "border-white/15 bg-slate-950/70 text-white/85 hover:bg-slate-800/90 hover:text-white",
              ]}
            >
              📖
            </button>

            <button
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              title="Live Chat"
              class={[
                "relative flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl border px-2.5 text-xs font-semibold shadow-xl backdrop-blur-md transition sm:px-3",
                chatOpen()
                  ? "border-cyan-400 bg-cyan-500/25 text-cyan-200"
                  : "border-white/15 bg-slate-950/70 text-white/85 hover:bg-slate-800/90 hover:text-white",
              ]}
            >
              <span>💬</span>
              <span class="hidden lg:inline">Chat</span>
              <Show when={unreadChatCount() > 0 && !chatOpen()}>
                <span class="absolute -top-1 -right-1 grid min-w-[18px] h-[18px] place-items-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-bold text-white shadow-md">
                  {unreadChatCount() > 9 ? "9+" : unreadChatCount()}
                </span>
              </Show>
            </button>

            <button
              type="button"
              onClick={() =>
                setActivePanel((p) => (p === "settings" ? "none" : "settings"))
              }
              title={locale() === "id" ? "Pengaturan Game" : "Game Settings"}
              class={[
                "flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl border px-3 text-xs font-bold shadow-xl backdrop-blur-md transition",
                activePanel() === "settings"
                  ? "border-violet-400 bg-violet-500/30 text-violet-100"
                  : "border-violet-400/40 bg-violet-500/20 text-violet-200 hover:bg-violet-500/30",
              ]}
            >
              <span>⚙️</span>
              <span class="hidden sm:inline">
                {locale() === "id" ? "Pengaturan" : "Settings"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title={
                isFullscreen()
                  ? locale() === "id"
                    ? "Keluar Layar Penuh"
                    : "Exit Fullscreen"
                  : locale() === "id"
                    ? "Layar Penuh Browser"
                    : "Browser Fullscreen"
              }
              class={[
                "grid h-10 w-10 cursor-pointer place-items-center rounded-2xl border text-sm font-bold shadow-xl backdrop-blur-md transition",
                isFullscreen()
                  ? "border-rose-400/50 bg-rose-500/25 text-rose-200 hover:bg-rose-500/35"
                  : "border-emerald-400/40 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30",
              ]}
            >
              {isFullscreen() ? "↙" : "⛶"}
            </button>
          </div>
        </div>

        {/* Mobile Center Status Pill */}
        <Show when={gameStatus() || (mode() === "online" && roomCode())}>
          <div class="pointer-events-auto mx-auto mt-2 flex flex-col items-center gap-1 md:hidden">
            <Show when={gameStatus()}>
              <div class="animate-pulse rounded-xl border border-amber-400/50 bg-slate-950/80 px-3 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-md">
                {gameStatus()}
              </div>
            </Show>
            <Show when={mode() === "online" && roomCode()}>
              <div class="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-slate-950/75 px-2.5 py-1 text-[10px] text-emerald-300 backdrop-blur-md">
                <span>
                  🟢 {roomCode()} ({onlinePlayers().length}/2)
                </span>
                <Show when={onlinePlayers().length < 2}>
                  <button
                    type="button"
                    onClick={handleCopyRoomLink}
                    class="rounded border border-emerald-400/40 bg-emerald-500/20 px-1.5 py-0.5 font-semibold"
                  >
                    🔗
                  </button>
                </Show>
              </div>
            </Show>
          </div>
        </Show>

        {/* Bottom Row: Player Pill + Quick In-Game Action Dock */}
        <div class="mt-auto flex flex-wrap items-end justify-between gap-2">
          {/* Bottom-Left: Your Player Capsule */}
          <div class="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStartDialogOpen(true)}
              title={
                locale() === "id"
                  ? "Klik untuk ubah nama"
                  : "Click to change name"
              }
              class={[
                "flex cursor-pointer items-center gap-2.5 rounded-2xl border bg-slate-950/70 px-3 py-2 text-left shadow-xl backdrop-blur-md transition hover:bg-slate-900/85",
                isBottomPlayerTurn()
                  ? "border-amber-400/55 ring-1 ring-amber-400/30"
                  : "border-white/15",
              ]}
            >
              <div class="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-indigo-600/90 text-base">
                👤
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="max-w-[130px] truncate text-xs font-bold text-white sm:max-w-[180px]">
                    {cameraOrientation() === "w"
                      ? whitePlayerName()
                      : blackPlayerName()}
                  </span>
                  <span class="rounded-full bg-amber-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                    {locale() === "id" ? "Skor" : "Score"}:{" "}
                    {cameraOrientation() === "w" ? whiteScore() : blackScore()}
                  </span>
                </div>
                <div class="flex items-center gap-1.5 text-[10px] text-white/60">
                  <span
                    class={[
                      "inline-block h-1.5 w-1.5 rounded-full",
                      isBottomPlayerTurn()
                        ? "animate-pulse bg-emerald-400"
                        : "bg-white/25",
                    ]}
                  />
                  <span>
                    {isBottomPlayerTurn()
                      ? locale() === "id"
                        ? "Giliran Anda!"
                        : "Your Turn!"
                      : locale() === "id"
                        ? "Menunggu..."
                        : "Waiting..."}
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Bottom-Right: Compact Floating Controls Dock */}
          <div class="pointer-events-auto flex flex-wrap items-center gap-1 rounded-2xl border border-white/15 bg-slate-950/75 p-1.5 shadow-xl backdrop-blur-md">
            <button
              type="button"
              onClick={() => setCameraPreset("perspective")}
              class={[
                "cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition",
                cameraPreset() === "perspective"
                  ? "bg-violet-500/30 text-violet-200 ring-1 ring-violet-400/50"
                  : "text-white/65 hover:bg-white/10 hover:text-white",
              ]}
            >
              🎥 <span class="hidden sm:inline">Orbit</span>
            </button>
            <button
              type="button"
              onClick={() => setCameraPreset("top")}
              class={[
                "cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition",
                cameraPreset() === "top"
                  ? "bg-violet-500/30 text-violet-200 ring-1 ring-violet-400/50"
                  : "text-white/65 hover:bg-white/10 hover:text-white",
              ]}
            >
              📐 <span class="hidden sm:inline">Top</span>
            </button>
            <button
              type="button"
              onClick={() => setCameraFlipped((v) => !v)}
              title={locale() === "id" ? "Balik Papan" : "Flip Board"}
              class="cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              🔄
            </button>
            <button
              type="button"
              onClick={() => setResetCameraTrigger((n) => n + 1)}
              title={locale() === "id" ? "Reset Kamera" : "Reset Camera"}
              class="cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              🧭
            </button>

            <div class="mx-1 h-5 w-px bg-white/15" />

            <button
              type="button"
              onClick={handleUndo}
              disabled={history().length === 0 || isGameOver()}
              class="cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-white/85 transition hover:bg-white/10 disabled:opacity-35"
            >
              ↩️ <span class="hidden sm:inline">Undo</span>
            </button>
            <button
              type="button"
              onClick={() => resetGame()}
              class="cursor-pointer rounded-xl bg-linear-to-r from-accent to-cyan-neon px-3 py-1.5 text-[11px] font-bold text-ink-950 transition hover:opacity-95"
            >
              🔄 {locale() === "id" ? "Baru" : "New"}
            </button>
          </div>
        </div>
      </div>
      </div>

      {/* Right Split Pane: Animated macOS Genie Live Chat (no blur, game stays playable on left) */}
      <Chess3dLiveChatPanel
        open={chatOpen()}
        onClose={() => setChatOpen(false)}
        locale={locale()}
        channelPath={chatChannelPath()}
        channelLabel={chatChannelLabel()}
        myPlayerId={myPlayerId()}
        myPlayerName={playerName() || playerNameInput() || "Player"}
        onUnreadCountChange={setUnreadChatCount}
      />

      {/* In-Game Settings Drawer */}
      <Chess3dSettingsDrawer
        open={activePanel() === "settings"}
        onClose={() => setActivePanel("none")}
        locale={locale()}
        mode={mode()}
        onSelectMode={(next) => {
          if (next === "online") {
            if (mode() !== "online") {
              updateWhiteScore(0)
              updateBlackScore(0)
            }
            setMode("online")
          } else {
            const changed = mode() !== next
            setMode(next)
            resetGame({ nextMode: next, resetScores: changed })
          }
        }}
        playerColor={playerColor()}
        onSelectPlayerColor={(color) => {
          setPlayerColor(color)
          resetGame({ nextColor: color })
        }}
        aiDiff={aiDiff()}
        onSelectAiDiff={(diff) => {
          setAiDiff(diff)
          resetGame({ nextDiff: diff })
        }}
        autoFlipLocal={autoFlipLocal()}
        onToggleAutoFlipLocal={() => setAutoFlipLocal((v) => !v)}
        playerNameInput={playerNameInput()}
        onPlayerNameInput={setPlayerNameInput}
        preferredColor={preferredColor()}
        onSelectPreferredColor={setPreferredColor}
        inputRoom={inputRoom()}
        onInputRoom={setInputRoom}
        onJoinOnlineRoom={(code) => void joinOnlineRoom(code)}
        onlineError={onlineError()}
        isOnlineConnected={isOnlineConnected()}
        roomCode={roomCode()}
        myOnlineColor={myOnlineColor()}
        onlinePlayers={onlinePlayers()}
        onCopyRoomLink={handleCopyRoomLink}
        theme3d={theme3d()}
        onSelectTheme3d={(t) => {
          setTheme3d(t)
          persistChess3dSession()
        }}
        cameraPreset={cameraPreset()}
        onSelectCameraPreset={(p) => {
          setCameraPreset(p)
          persistChess3dSession()
        }}
        onFlipBoard={() => setCameraFlipped((v) => !v)}
        onResetCamera={() => setResetCameraTrigger((n) => n + 1)}
      />

      {/* In-Game History Drawer */}
      <Chess3dHistoryDrawer
        open={activePanel() === "history"}
        onClose={() => setActivePanel("none")}
        locale={locale()}
        history={history()}
        fen={fen()}
        isGameOver={isGameOver()}
        onUndo={handleUndo}
        onNewGame={() => resetGame()}
      />

      {/* In-Game How-To-Play Modal */}
      <Show when={activePanel() === "guide"}>
        <div
          role="dialog"
          aria-modal="true"
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActivePanel("none")
          }}
        >
          <div class="relative max-h-[88dvh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/15 bg-slate-950/95 p-4 shadow-2xl sm:p-6">
            <button
              type="button"
              onClick={() => setActivePanel("none")}
              class="sticky top-0 z-10 float-right grid h-9 w-9 cursor-pointer place-items-center rounded-xl border border-white/15 bg-slate-900/90 text-xs font-bold text-white/80 transition hover:bg-slate-800 hover:text-white"
              aria-label="Close guide"
            >
              ✕
            </button>
            <div class="[&>section]:mt-0">
              <GameHowToPlaySection gameId="chess3d" />
            </div>
          </div>
        </div>
      </Show>

      {/* In-Game Victory / Play-Again Modal (works in normal & native Fullscreen) */}
      <Show when={playAgainOpen()}>
        <div
          role="dialog"
          aria-modal="true"
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div class="w-full max-w-md rounded-2xl border border-amber-400/25 bg-slate-900/95 p-6 text-center text-slate-100 shadow-2xl">
            <div class="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-amber-400/35 bg-amber-400/15 text-3xl shadow-lg">
              🏆
            </div>
            <h3 class="font-display text-xl font-bold text-white">
              {victoryTitle()}
            </h3>
            <Show when={gameStatus()}>
              <p class="mt-1 text-sm font-medium text-amber-200">
                {gameStatus()}
              </p>
            </Show>
            <p class="mt-1 text-sm text-slate-400">
              {locale() === "id"
                ? "Apakah Anda ingin bermain lagi?"
                : "Would you like to play again?"}
            </p>
            <div class="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
              <div>
                <div class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  {locale() === "id" ? "Skor Putih" : "White Score"}
                </div>
                <div class="mt-0.5 font-mono text-base font-bold text-amber-300">
                  {whiteScore()}
                </div>
              </div>
              <div>
                <div class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  {locale() === "id" ? "Skor Hitam" : "Black Score"}
                </div>
                <div class="mt-0.5 font-mono text-base font-bold text-amber-300">
                  {blackScore()}
                </div>
              </div>
            </div>
            <div class="mt-6 flex flex-wrap justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => setPlayAgainOpen(false)}
                class="border-white/15 bg-white/5 text-white hover:bg-white/10"
              >
                {locale() === "id" ? "Lihat Papan" : "View Board"}
              </Button>
              <Button
                onClick={() => {
                  setPlayAgainOpen(false)
                  setShowFireworks(false)
                  resetGame()
                }}
                class="bg-gradient-to-r from-accent to-cyan-neon font-bold text-ink-950 hover:opacity-95"
              >
                🔄 {locale() === "id" ? "Main Lagi" : "Play Again"}
              </Button>
            </div>
          </div>
        </div>
      </Show>

      <GameStartDialog
        open={startDialogOpen() && !isFullscreen()}
        onOpenChange={setStartDialogOpen}
        gameId="chess3d"
        gameTitle={
          locale() === "id"
            ? "Game Catur 3D (Babylon.js)"
            : "3D Chess Arena (Babylon.js)"
        }
        initialName={playerName()}
        onConfirmStart={(name) => {
          setPlayerName(name)
          setPlayerNameInput(name)
          setStartDialogOpen(false)
          setHasStarted(true)
          if (mode() === "online" && inputRoom().trim()) {
            void joinOnlineRoom(inputRoom())
          } else if (hasRestoredSession) {
            startTimer()
            persistChess3dSession()
          } else {
            resetGame()
          }
        }}
      />
    </div>
  )
}

export default GamesChess3dPage
