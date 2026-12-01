import { For, Show, createEffect, createMemo, createSignal, onCleanup, onSettled } from "solid-js"
import type { PieceSymbol, Square } from "chess.js"
import { Link, type PortfolioResponse } from "@repo/libs"
import { Button } from "@repo/ui"
import { Footer } from "../../../components/Footer.tsx"
import { MetaSEO } from "../../../components/MetaSEO.tsx"
import { Navigation } from "../../../components/Navigation.tsx"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import {
  Chess3dBoard,
  type BoardTheme3d,
  type CameraPreset3d,
} from "./components/Chess3dBoard.tsx"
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
import { GameCommentsSection } from "../components/GameCommentsSection.tsx"
import { GameHowToPlaySection } from "../components/GameHowToPlaySection.tsx"
import { GamePlayAgainDialog } from "../components/GamePlayAgainDialog.tsx"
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

export function GamesChess3dPage(props: GamesChess3dPageProps) {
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

  // Timer state
  const [timeControl, setTimeControl] = createSignal<number>(0)
  const [whiteTime, setWhiteTime] = createSignal<number>(0)
  const [blackTime, setBlackTime] = createSignal<number>(0)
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

  const formatTime = (secs: number) => {
    if (timeControl() <= 0 || secs <= 0) return "∞"
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? "0" : ""}${s}`
  }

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
      if (e.key === "Escape" && isFullscreen() && !document.fullscreenElement) {
        setIsFullscreen(false)
      }
    }
    document.addEventListener("fullscreenchange", onFullscreenChange)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange)
      window.removeEventListener("keydown", onKeyDown)
    }
  })

  return (
    <div class="relative min-h-screen bg-slate-950 text-slate-100">
      <FireworksCanvas active={showFireworks()} />
      <MetaSEO
        title={
          locale() === "id"
            ? "Game Catur 3D (Babylon.js) vs AI & Online"
            : "3D Chess Arena (Babylon.js) vs AI & Online"
        }
        description="Main catur 3D interaktif berbasis Babylon.js WebGL — Kamera orbit 360°, bayangan real-time, tanding lawan AI, 2P lokal, atau online multiplayer Firebase Realtime Database."
      />
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <main class="container-x pt-28 pb-20 sm:pt-32">
        {/* Header Breadcrumb */}
        <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/games"
            class="group inline-flex items-center gap-2 text-xs font-mono text-white/60 hover:text-white transition"
          >
            ← {locale() === "id" ? "Kembali ke Arcade Games" : "Back to Arcade Games"}
          </Link>

          <div class="flex items-center gap-2">
            <Link
              href="/games/chess"
              class="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/75 hover:bg-white/10 hover:text-white transition"
            >
              ♟️ {locale() === "id" ? "Mode 2D Klasik" : "Classic 2D Mode"}
            </Link>
            <span class="rounded-full border border-violet-400/40 bg-violet-400/15 px-3 py-1 text-xs font-semibold text-violet-300">
              👑 3D BABYLON.JS
            </span>
          </div>
        </div>

        <div class="grid gap-8 lg:grid-cols-12">
          {/* Main 3D Chess Viewport (Col 8) */}
          <div
            ref={(el) => {
              arenaContainerRef = el
            }}
            class={[
              "flex flex-col items-center",
              isFullscreen()
                ? "fixed inset-0 z-50 h-screen w-screen bg-slate-900 p-3 sm:p-4"
                : "lg:col-span-8",
            ]}
          >
            <Show when={isFullscreen()}>
              <FireworksCanvas active={showFireworks()} />
            </Show>
            {/* Top Opponent Bar */}
            <div class="w-full mb-2 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 backdrop-blur-sm">
              <div class="flex items-center gap-3">
                <div class="grid h-8 w-8 place-items-center rounded-xl bg-slate-800 text-lg">
                  {mode() === "ai" ? "🤖" : "👤"}
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-bold text-white">
                      {cameraOrientation() === "w" ? blackPlayerName() : whitePlayerName()}
                    </span>
                    <span class="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {locale() === "id" ? "Skor" : "Score"}:{" "}
                      {cameraOrientation() === "w" ? blackScore() : whiteScore()}
                    </span>
                  </div>
                  <div class="text-[10px] text-white/50">
                    {(cameraOrientation() === "w"
                      ? activeTurn() === "b"
                      : activeTurn() === "w")
                      ? isAiThinking()
                        ? "Thinking..."
                        : "Turn Now"
                      : "Waiting..."}
                  </div>
                </div>
              </div>

              <div
                class={[
                  "rounded-xl border px-3 py-1 font-mono text-sm font-bold tabular-nums transition",
                  (cameraOrientation() === "w"
                    ? activeTurn() === "b"
                    : activeTurn() === "w")
                    ? "border-amber-400/50 bg-amber-400/10 text-amber-300 shadow-glow"
                    : "border-white/10 bg-white/5 text-white/60",
                ]}
              >
                {formatTime(cameraOrientation() === "w" ? blackTime() : whiteTime())}
              </div>
            </div>

            {/* Online Room Banner */}
            <Show when={mode() === "online" && roomCode()}>
              <div class="w-full mb-2 flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300">
                <span>
                  🟢 Room: <strong class="font-mono">{roomCode()}</strong>
                </span>
                <Show when={onlinePlayers().length < 2}>
                  <button
                    type="button"
                    onClick={() => {
                      const link = `${window.location.origin}/games/chess3d?room=${roomCode()}`
                      navigator.clipboard.writeText(link)
                      alert(
                        locale() === "id"
                          ? "Link room disalin! Bagikan ke lawan."
                          : "Room link copied! Share with opponent."
                      )
                    }}
                    class="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 font-semibold hover:bg-emerald-500/30 transition"
                  >
                    🔗 {locale() === "id" ? "Salin Link Room" : "Copy Room Link"}
                  </button>
                </Show>
              </div>
            </Show>

            {/* Status Banner */}
            <Show when={gameStatus()}>
              <div class="w-full mb-3 rounded-xl border border-amber-400/40 bg-amber-400/15 p-2.5 text-center text-xs font-bold text-amber-200 animate-pulse">
                {gameStatus()}
              </div>
            </Show>

            {/* 3D Camera & Theme Toolbar */}
            <div class="w-full mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCameraPreset("perspective")}
                  class={[
                    "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer",
                    cameraPreset() === "perspective"
                      ? "border-violet-400 bg-violet-400/20 text-violet-200"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                  ]}
                >
                  🎥 {locale() === "id" ? "3D Orbit" : "3D Orbit"}
                </button>
                <button
                  type="button"
                  onClick={() => setCameraPreset("top")}
                  class={[
                    "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer",
                    cameraPreset() === "top"
                      ? "border-violet-400 bg-violet-400/20 text-violet-200"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                  ]}
                >
                  📐 {locale() === "id" ? "Tampak Atas" : "Top View"}
                </button>
                <button
                  type="button"
                  onClick={() => setCameraFlipped((v) => !v)}
                  class="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  🔄 {locale() === "id" ? "Balik Papan" : "Flip Board"}
                </button>
                <button
                  type="button"
                  onClick={() => setResetCameraTrigger((n) => n + 1)}
                  class="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  🧭 {locale() === "id" ? "Reset Kamera" : "Reset Camera"}
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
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
                      onClick={() => setTheme3d(item.id)}
                      class={[
                        "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer",
                        theme3d() === item.id
                          ? "border-cyan-400 bg-cyan-400/20 text-cyan-200"
                          : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                      ]}
                    >
                      {item.label}
                    </button>
                  )}
                </For>

                <Show when={isFullscreen()}>
                  <button
                    type="button"
                    onClick={() => {
                      if (history().length > 0) {
                        game.undo()
                        if (mode() === "ai") game.undo()
                        setSelectedSquare(null)
                        setPossibleMoves([])
                        updateLastMove(null)
                        updateStatus()
                        persistChess3dSession()
                      }
                    }}
                    disabled={history().length === 0 || isGameOver()}
                    class="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/80 hover:bg-white/10 disabled:opacity-40 transition cursor-pointer"
                  >
                    ↩️ Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => resetGame()}
                    class="rounded-lg border border-amber-400/35 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-400/25 transition cursor-pointer"
                  >
                    🔄 {locale() === "id" ? "Baru" : "Reset"}
                  </button>
                </Show>

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  class={[
                    "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer",
                    isFullscreen()
                      ? "border-rose-400/45 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
                      : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25",
                  ]}
                >
                  {isFullscreen()
                    ? locale() === "id"
                      ? "✕ Keluar Fullscreen"
                      : "✕ Exit Fullscreen"
                    : "⛶ Fullscreen"}
                </button>
              </div>
            </div>

            {/* Babylon.js 3D WebGL Canvas */}
            <div
              style={{
                background:
                  "radial-gradient(ellipse at 50% 52%, #58585e 0%, #323237 54%, #141417 100%)",
              }}
              class={[
                "relative w-full rounded-3xl border-2 border-white/15 shadow-2xl overflow-hidden select-none",
                isFullscreen() ? "flex-1 min-h-0" : "h-[460px] sm:h-[560px]",
              ]}
            >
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
              <div class="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/15 bg-slate-900/75 px-2.5 py-1 text-[10px] font-mono text-white/80 backdrop-blur-sm">
                {locale() === "id"
                  ? "Drag: Putar 360° • Scroll: Zoom • Klik bidak & petak untuk jalan"
                  : "Drag: Orbit 360° • Scroll: Zoom • Tap piece & square to move"}
              </div>
            </div>

            {/* Bottom Player Bar */}
            <div class="w-full mt-2 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 backdrop-blur-sm">
              <div class="flex items-center gap-3">
                <div class="grid h-8 w-8 place-items-center rounded-xl bg-indigo-600 text-lg">
                  👤
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-bold text-white">
                      {cameraOrientation() === "w" ? whitePlayerName() : blackPlayerName()}
                    </span>
                    <span class="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {locale() === "id" ? "Skor" : "Score"}:{" "}
                      {cameraOrientation() === "w" ? whiteScore() : blackScore()}
                    </span>
                  </div>
                  <div class="text-[10px] text-white/50">
                    {(cameraOrientation() === "w"
                      ? activeTurn() === "w"
                      : activeTurn() === "b")
                      ? "Turn Now"
                      : "Waiting..."}
                  </div>
                </div>
              </div>

              <div
                class={[
                  "rounded-xl border px-3 py-1 font-mono text-sm font-bold tabular-nums transition",
                  (cameraOrientation() === "w"
                    ? activeTurn() === "w"
                    : activeTurn() === "b")
                    ? "border-amber-400/50 bg-amber-400/10 text-amber-300 shadow-glow"
                    : "border-white/10 bg-white/5 text-white/60",
                ]}
              >
                {formatTime(cameraOrientation() === "w" ? whiteTime() : blackTime())}
              </div>
            </div>

            {/* In-Fullscreen Victory Play-Again Modal */}
            <Show when={isFullscreen() && playAgainOpen()}>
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
          </div>

          {/* Right Control Panel (Col 4) */}
          <div class="lg:col-span-4 space-y-5">
            <div class="glass rounded-3xl p-5 border-white/10 bg-white/[0.03]">
              <h3 class="text-xs font-bold tracking-wider text-slate-400 uppercase">
                {locale() === "id" ? "Mode Permainan" : "Game Mode"}
              </h3>

              <div class="mt-3 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const changed = mode() !== "ai"
                    setMode("ai")
                    resetGame({ nextMode: "ai", resetScores: changed })
                  }}
                  class={[
                    "rounded-xl border py-2 px-3 text-center text-xs font-bold transition",
                    mode() === "ai"
                      ? "border-accent bg-accent/20 text-white"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                  ]}
                >
                  🤖 VS AI
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const changed = mode() !== "local"
                    setMode("local")
                    resetGame({ nextMode: "local", resetScores: changed })
                  }}
                  class={[
                    "rounded-xl border py-2 px-3 text-center text-xs font-bold transition",
                    mode() === "local"
                      ? "border-accent bg-accent/20 text-white"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                  ]}
                >
                  👥 2P Local
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (mode() !== "online") {
                      updateWhiteScore(0)
                      updateBlackScore(0)
                    }
                    setMode("online")
                  }}
                  class={[
                    "rounded-xl border py-2 px-3 text-center text-xs font-bold transition",
                    mode() === "online"
                      ? "border-accent bg-accent/20 text-white"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                  ]}
                >
                  🌐 Online
                </button>
              </div>

              <Show when={mode() === "local"}>
                <div class="mt-4 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setAutoFlipLocal((v) => !v)}
                    class={[
                      "w-full rounded-xl border py-2 px-3 text-xs font-semibold transition",
                      autoFlipLocal()
                        ? "border-violet-400 bg-violet-400/20 text-violet-200"
                        : "border-white/10 bg-white/5 text-white/65 hover:text-white",
                    ]}
                  >
                    🎥{" "}
                    {locale() === "id"
                      ? `Putar Kamera Otomatis per Giliran: ${autoFlipLocal() ? "ON" : "OFF"}`
                      : `Auto-Rotate Camera per Turn: ${autoFlipLocal() ? "ON" : "OFF"}`}
                  </button>
                </div>
              </Show>

              <Show when={mode() === "ai"}>
                <div class="mt-4 pt-3 border-t border-white/10 space-y-3">
                  <div>
                    <label class="text-[11px] font-medium text-slate-400 block mb-1.5">
                      {locale() === "id" ? "Bermain Sebagai:" : "Play As:"}
                    </label>
                    <div class="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPlayerColor("w")
                          resetGame({ nextColor: "w" })
                        }}
                        class={[
                          "rounded-lg border py-1.5 text-center text-[11px] font-semibold transition",
                          playerColor() === "w"
                            ? "border-amber-400 bg-amber-400/20 text-amber-300"
                            : "border-white/10 bg-white/5 text-white/50 hover:text-white",
                        ]}
                      >
                        ♔ {locale() === "id" ? "Putih (White)" : "White"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPlayerColor("b")
                          resetGame({ nextColor: "b" })
                        }}
                        class={[
                          "rounded-lg border py-1.5 text-center text-[11px] font-semibold transition",
                          playerColor() === "b"
                            ? "border-amber-400 bg-amber-400/20 text-amber-300"
                            : "border-white/10 bg-white/5 text-white/50 hover:text-white",
                        ]}
                      >
                        ♚ {locale() === "id" ? "Hitam (Black)" : "Black"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label class="text-[11px] font-medium text-slate-400 block mb-1.5">
                      {locale() === "id" ? "Tingkat Kesulitan Bot:" : "Bot Difficulty:"}
                    </label>
                    <div class="grid grid-cols-3 gap-2">
                      <For each={["easy", "medium", "hard"] as AiDifficulty[]}>
                        {(diff) => (
                          <button
                            type="button"
                            onClick={() => {
                              setAiDiff(diff)
                              resetGame({ nextDiff: diff })
                            }}
                            class={[
                              "rounded-lg border py-1.5 text-center text-[11px] font-semibold uppercase transition",
                              aiDiff() === diff
                                ? "border-amber-400 bg-amber-400/20 text-amber-300"
                                : "border-white/10 bg-white/5 text-white/50 hover:text-white",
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

              <Show when={mode() === "online"}>
                <div class="mt-4 pt-3 border-t border-white/10 space-y-3">
                  <div>
                    <label class="text-[11px] font-medium text-slate-400 block mb-1">
                      {locale() === "id" ? "Nama Anda:" : "Your Name:"}
                    </label>
                    <input
                      type="text"
                      placeholder="Nama Anda"
                      value={playerNameInput()}
                      onInput={(e) => setPlayerNameInput(e.currentTarget.value)}
                      class="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label class="text-[11px] font-medium text-slate-400 block mb-1">
                      {locale() === "id"
                        ? "Pilihan Bidak (Pemain 1):"
                        : "Preferred Piece Color (Player 1):"}
                    </label>
                    <div class="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPreferredColor("w")}
                        class={[
                          "rounded-lg border py-1.5 text-center text-[11px] font-semibold transition",
                          preferredColor() === "w"
                            ? "border-amber-400 bg-amber-400/20 text-amber-300"
                            : "border-white/10 bg-white/5 text-white/50 hover:text-white",
                        ]}
                      >
                        ♔ {locale() === "id" ? "Putih (White)" : "White"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreferredColor("b")}
                        class={[
                          "rounded-lg border py-1.5 text-center text-[11px] font-semibold transition",
                          preferredColor() === "b"
                            ? "border-amber-400 bg-amber-400/20 text-amber-300"
                            : "border-white/10 bg-white/5 text-white/50 hover:text-white",
                        ]}
                      >
                        ♚ {locale() === "id" ? "Hitam (Black)" : "Black"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label class="text-[11px] font-medium text-slate-400 block mb-1">
                      {locale() === "id" ? "Kode Room:" : "Room Code:"}
                    </label>
                    <div class="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="misal: catur3d"
                        value={inputRoom()}
                        onInput={(e) => setInputRoom(e.currentTarget.value)}
                        class="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-accent focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => joinOnlineRoom(inputRoom())}
                        class="rounded-xl bg-accent px-4 py-2 text-xs font-bold text-ink-950 hover:opacity-95"
                      >
                        {locale() === "id" ? "Masuk Room" : "Join Room"}
                      </button>
                    </div>
                  </div>

                  <Show when={onlineError()}>
                    {(err) => (
                      <div class="rounded-xl border border-rose-500/40 bg-rose-500/15 p-2.5 text-center text-xs font-semibold text-rose-300">
                        ⚠️ {err()}
                      </div>
                    )}
                  </Show>

                  <Show when={isOnlineConnected()}>
                    <div class="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs font-semibold text-emerald-300 space-y-1.5">
                      <div class="flex items-center justify-between">
                        <span>
                          ✓ Room: <span class="font-mono underline">{roomCode()}</span>
                        </span>
                        <span class="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-200">
                          {onlinePlayers().length}/2 Players
                        </span>
                      </div>
                      <div class="text-[11px] text-white/80">
                        Bidak Anda:{" "}
                        <span class="text-amber-300 font-bold">
                          {myOnlineColor() === "w" ? "♔ Putih (White)" : "♚ Hitam (Black)"}
                        </span>
                      </div>
                      <div class="text-[11px] text-white/60">
                        Pemain di Room:{" "}
                        {onlinePlayers()
                          .map((p) => `${p.name} (${p.color === "w" ? "Putih" : "Hitam"})`)
                          .join(" vs ")}
                      </div>
                    </div>
                  </Show>
                </div>
              </Show>
            </div>

            {/* Action Buttons */}
            <div class="flex gap-2">
              <button
                type="button"
                onClick={() => resetGame()}
                class="flex-1 rounded-2xl bg-gradient-to-r from-accent to-cyan-neon py-3 px-4 text-center text-xs font-bold text-ink-950 shadow-lg transition hover:opacity-95"
              >
                🔄 {locale() === "id" ? "Game Baru" : "New Game"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (history().length > 0) {
                    game.undo()
                    if (mode() === "ai") game.undo()
                    setSelectedSquare(null)
                    setPossibleMoves([])
                    updateLastMove(null)
                    updateStatus()
                    persistChess3dSession()
                  }
                }}
                disabled={history().length === 0 || isGameOver()}
                class="rounded-2xl border border-white/10 bg-white/5 py-3 px-4 text-center text-xs font-bold text-white transition hover:bg-white/10 disabled:opacity-40"
              >
                ↩️ Undo
              </button>
            </div>

            {/* Move History */}
            <div class="glass rounded-3xl p-5 border-white/10 bg-white/[0.03]">
              <div class="flex items-center justify-between mb-3">
                <h3 class="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  {locale() === "id" ? "Catatan Langkah (PGN)" : "Move History (PGN)"}
                </h3>
                <span
                  class="text-[10px] font-mono text-white/40 truncate max-w-[140px]"
                  title={fen()}
                >
                  {fen().slice(0, 15)}...
                </span>
              </div>

              <div class="max-h-48 overflow-y-auto pr-2 text-xs font-mono space-y-1">
                <Show
                  when={history().length > 0}
                  fallback={
                    <div class="text-white/40 italic text-center py-4">
                      {locale() === "id" ? "Belum ada langkah" : "No moves played yet"}
                    </div>
                  }
                >
                  <div class="grid grid-cols-2 gap-x-4 gap-y-1">
                    <For each={history()}>
                      {(move, idx) => (
                        <Show when={idx() % 2 === 0}>
                          <div class="flex items-center gap-2 text-white/80">
                            <span class="text-white/40 min-w-[20px]">
                              {Math.floor(idx() / 2) + 1}.
                            </span>
                            <span class="font-bold">{move}</span>
                            <Show when={history()[idx() + 1]}>
                              <span class="text-slate-300 ml-2">
                                {history()[idx() + 1]}
                              </span>
                            </Show>
                          </div>
                        </Show>
                      )}
                    </For>
                  </div>
                </Show>
              </div>
            </div>
          </div>
        </div>

        <GameHowToPlaySection gameId="chess3d" />
        <GameCommentsSection gameSlug="chess3d" />
      </main>

      <GamePlayAgainDialog
        open={playAgainOpen() && !isFullscreen()}
        onOpenChange={setPlayAgainOpen}
        title={victoryTitle()}
        subtitle={gameStatus()}
        stats={[
          {
            label: locale() === "id" ? "Skor Putih" : "White Score",
            value: () => String(whiteScore()),
          },
          {
            label: locale() === "id" ? "Skor Hitam" : "Black Score",
            value: () => String(blackScore()),
          },
        ]}
        secondaryLabel={locale() === "id" ? "Lihat Papan" : "View Board"}
        onPlayAgain={() => {
          setPlayAgainOpen(false)
          setShowFireworks(false)
          resetGame()
        }}
      />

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

      <Footer profile={props.portfolio?.profile} />
    </div>
  )
}

export default GamesChess3dPage
