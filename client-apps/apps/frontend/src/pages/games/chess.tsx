import { For, Show, createEffect, createSignal, onCleanup, onSettled } from "solid-js"
import { Chess, type Square, type PieceSymbol } from "chess.js"
import { Link, type PortfolioResponse } from "@repo/libs"
import { Footer } from "../../components/Footer.tsx"
import { Navigation } from "../../components/Navigation.tsx"
import { MetaSEO } from "../../components/MetaSEO.tsx"
import { GameCommentsSection } from "./components/GameCommentsSection.tsx"
import { GamePlayAgainDialog } from "./components/GamePlayAgainDialog.tsx"
import {
  GameStartDialog,
  consumePendingGameAutoStart,
  getSavedGamePlayerName,
} from "./components/GameStartDialog.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"

interface GamesChessPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

type GameMode = "ai" | "local" | "online"
type AiDifficulty = "easy" | "medium" | "hard"

// Interactive Fireworks Exploding Canvas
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
      ref={canvasRef}
      class={`fixed inset-0 z-50 pointer-events-none ${!props.active ? "hidden" : ""}`}
    />
  )
}

// Web Audio Sound FX Generator
function playSound(type: "move" | "capture" | "check" | "gameover") {
  if (typeof window === "undefined") return
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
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
    // Audio Context restricted
  }
}

// Chess Piece SVG Image URLs (Local Vector Asset Set)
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

// Material Evaluation weights
const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1, n: 3, b: 3, r: 5, q: 9, k: 0,
}

export function GamesChessPage(props: GamesChessPageProps) {
  const { locale } = useFrontendI18n()
  const game = new Chess()

  // Signals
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

  // Score & Celebration Fireworks
  const [whiteScore, setWhiteScore] = createSignal(0)
  const [blackScore, setBlackScore] = createSignal(0)
  const [showFireworks, setShowFireworks] = createSignal(false)
  const [playAgainOpen, setPlayAgainOpen] = createSignal(false)
  const [victoryTitle, setVictoryTitle] = createSignal("")
  let victoryDialogTimer: ReturnType<typeof setTimeout> | null = null

  const triggerVictory = (winnerColor: "w" | "b") => {
    if (winnerColor === "w") {
      setWhiteScore((s) => s + 1)
    } else {
      setBlackScore((s) => s + 1)
    }
    setShowFireworks(true)
    setTimeout(() => setShowFireworks(false), 7000)

    const isPlayerVictory =
      mode() === "local" ||
      (mode() === "ai" && winnerColor === playerColor()) ||
      (mode() === "online" && winnerColor === myOnlineColor())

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

      if (victoryDialogTimer) clearTimeout(victoryDialogTimer)
      victoryDialogTimer = setTimeout(() => {
        setPlayAgainOpen(true)
      }, 450)
    }
  }

  // Online Multiplayer State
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
  const [onlinePlayers, setOnlinePlayers] = createSignal<
    { id: string; name: string; color: "w" | "b" }[]
  >([])
  let wsClient: WebSocket | null = null

  // Timer / Clock state (in seconds)
  const [timeControl, setTimeControl] = createSignal<number>(300) // 5 min default
  const [whiteTime, setWhiteTime] = createSignal<number>(300)
  const [blackTime, setBlackTime] = createSignal<number>(300)
  let timerInterval: ReturnType<typeof setInterval> | null = null

  // Start clock timer
  const startTimer = () => {
    if (timerInterval) clearInterval(timerInterval)
    if (timeControl() <= 0) return

    timerInterval = setInterval(() => {
      if (isGameOver()) return
      if (game.turn() === "w") {
        setWhiteTime((t) => {
          if (t <= 1) {
            if (!isGameOver()) {
              setIsGameOver(true)
              setGameStatus(locale() === "id" ? "Hitam menang! (Putih kehabisan waktu) 🎉" : "Black wins! (White timeout) 🎉")
              playSound("gameover")
              triggerVictory("b")
            }
            return 0
          }
          return t - 1
        })
      } else {
        setBlackTime((t) => {
          if (t <= 1) {
            if (!isGameOver()) {
              setIsGameOver(true)
              setGameStatus(locale() === "id" ? "Putih menang! (Hitam kehabisan waktu) 🎉" : "White wins! (Black timeout) 🎉")
              playSound("gameover")
              triggerVictory("w")
            }
            return 0
          }
          return t - 1
        })
      }
    }, 1000)
  }

  onCleanup(() => {
    if (timerInterval) clearInterval(timerInterval)
    if (victoryDialogTimer) clearTimeout(victoryDialogTimer)
    if (wsClient) wsClient.close()
  })

  // Format Timer mm:ss
  const formatTime = (secs: number) => {
    if (secs <= 0 && timeControl() <= 0) return "∞"
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? "0" : ""}${s}`
  }

  // Material evaluation advantage
  const materialAdvantage = () => {
    let whiteScore = 0
    let blackScore = 0
    const board = game.board()
    for (const row of board) {
      for (const cell of row) {
        if (cell) {
          const val = PIECE_VALUES[cell.type]
          if (cell.color === "w") whiteScore += val
          else blackScore += val
        }
      }
    }
    return whiteScore - blackScore
  }

  // Update Game Status
  const updateStatus = () => {
    setFen(game.fen())
    setHistory(game.history())

    if (game.isCheckmate()) {
      if (!isGameOver()) {
        setIsGameOver(true)
        const winnerColor: "w" | "b" = game.turn() === "w" ? "b" : "w"
        const winnerName = winnerColor === "w" ? (locale() === "id" ? "Putih" : "White") : (locale() === "id" ? "Hitam" : "Black")
        setGameStatus(locale() === "id" ? `Skakmat! ${winnerName} Menang! 🎉` : `Checkmate! ${winnerName} Wins! 🎉`)
        playSound("gameover")
        triggerVictory(winnerColor)
      }
    } else if (game.isDraw()) {
      setIsGameOver(true)
      if (game.isStalemate()) setGameStatus(locale() === "id" ? "Remis! (Stalemate)" : "Draw! (Stalemate)")
      else if (game.isThreefoldRepetition()) setGameStatus(locale() === "id" ? "Remis! (3x Pengulangan)" : "Draw! (3fold repetition)")
      else if (game.isInsufficientMaterial()) setGameStatus(locale() === "id" ? "Remis! (Kekurangan Bidak)" : "Draw! (Insufficient Material)")
      else setGameStatus(locale() === "id" ? "Remis!" : "Draw!")
      playSound("gameover")
    } else if (game.inCheck()) {
      setGameStatus(locale() === "id" ? "SKAK!" : "CHECK!")
      playSound("check")
    } else {
      setGameStatus("")
    }
  }

  // Reset Game
  const resetGame = () => {
    if (victoryDialogTimer) {
      clearTimeout(victoryDialogTimer)
      victoryDialogTimer = null
    }
    setPlayAgainOpen(false)
    game.reset()
    setSelectedSquare(null)
    setPossibleMoves([])
    setLastMove(null)
    setIsGameOver(false)
    setGameStatus("")
    setWhiteTime(timeControl())
    setBlackTime(timeControl())
    updateStatus()
    startTimer()

    // If AI is White, trigger AI move
    if (mode() === "ai" && playerColor() === "b") {
      makeAiMove()
    }
  }

  // AI Move Decision (Stockfish-like heuristic Engine)
  const makeAiMove = () => {
    if (game.isGameOver()) return
    setIsAiThinking(true)

    setTimeout(() => {
      const moves = game.moves({ verbose: true })
      if (moves.length === 0) {
        setIsAiThinking(false)
        return
      }

      let selectedMove = moves[0]!

      if (aiDiff() === "easy") {
        // Random move
        selectedMove = moves[Math.floor(Math.random() * moves.length)]!
      } else {
        // Greedy / Heuristic move evaluation (Captures & Checks priority)
        let bestScore = -9999
        for (const m of moves) {
          game.move(m)
          let score = -materialAdvantage() * (game.turn() === "b" ? 1 : -1)
          if (m.captured) score += PIECE_VALUES[m.captured] * 10
          if (m.san.includes("+")) score += 5
          if (m.san.includes("#")) score += 1000
          game.undo()

          // Add slight randomness for variety
          score += Math.random() * (aiDiff() === "medium" ? 3 : 1)

          if (score > bestScore) {
            bestScore = score
            selectedMove = m
          }
        }
      }

      const moveRes = game.move(selectedMove)
      setIsAiThinking(false)

      if (moveRes) {
        setLastMove({ from: moveRes.from, to: moveRes.to })
        if (moveRes.captured) playSound("capture")
        else playSound("move")
        updateStatus()

        // Broadcast to Online WS if applicable
        if (mode() === "online" && wsClient && wsClient.readyState === WebSocket.OPEN) {
          wsClient.send(JSON.stringify({ type: "move", from: moveRes.from, to: moveRes.to, promotion: moveRes.promotion }))
        }
      }
    }, 350)
  }

  // Handle Square Selection and Move Execution
  const handleSquareClick = (sq: Square) => {
    if (!hasStarted()) {
      setStartDialogOpen(true)
      return
    }
    if (isGameOver() || isAiThinking()) return

    // In AI mode, check turn match
    if (mode() === "ai" && game.turn() !== playerColor()) return

    // In Online mode, check turn match and assigned color
    if (mode() === "online" && game.turn() !== myOnlineColor()) return

    const selected = selectedSquare()

    if (selected) {
      if (selected === sq) {
        // Deselect
        setSelectedSquare(null)
        setPossibleMoves([])
        return
      }

      // Try making a move
      const moves = game.moves({ square: selected, verbose: true })
      const validMove = moves.find((m) => m.to === sq)

      if (validMove) {
        const moveRes = game.move({
          from: selected,
          to: sq,
          promotion: "q", // Auto queen promotion for smooth play
        })

        if (moveRes) {
          setLastMove({ from: moveRes.from, to: moveRes.to })
          setSelectedSquare(null)
          setPossibleMoves([])

          if (moveRes.captured) playSound("capture")
          else playSound("move")

          updateStatus()

          // Broadcast to Online WS
          if (mode() === "online" && wsClient && wsClient.readyState === WebSocket.OPEN) {
            wsClient.send(
              JSON.stringify({
                type: "move",
                senderId: myPlayerId(),
                from: moveRes.from,
                to: moveRes.to,
                promotion: moveRes.promotion,
                fen: game.fen(),
                history: game.history(),
              })
            )
          }

          // Trigger AI turn if in AI mode
          if (mode() === "ai" && !game.isGameOver()) {
            makeAiMove()
          }
          return
        }
      }
    }

    // Select piece on square if belongs to active turn and assigned color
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

  // Setup Online Multiplayer WebSocket
  const joinOnlineRoom = (codeToJoin: string) => {
    if (!codeToJoin.trim()) return
    const cleanCode = codeToJoin.trim().toLowerCase()
    setRoomCode(cleanCode)
    setOnlineError(null)

    // Update URL search parameter ?room=cleanCode in browser without reload
    try {
      const urlObj = new URL(window.location.href)
      urlObj.searchParams.set("room", cleanCode)
      window.history.pushState({}, "", urlObj.toString())
    } catch {
      // fallback
    }

    if (wsClient) wsClient.close()

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
    let wsHost = window.location.host
    if (import.meta.env.VITE_API_BASE_URL) {
      try {
        wsHost = new URL(import.meta.env.VITE_API_BASE_URL).host
      } catch {
        // fallback
      }
    }

    const name = encodeURIComponent(playerNameInput().trim() || "Player")
    const color = preferredColor()
    const url = `${protocol}//${wsHost}/ws/chess?room=${encodeURIComponent(cleanCode)}&name=${name}&color=${color}`
    wsClient = new WebSocket(url)

    wsClient.onopen = () => {
      setIsOnlineConnected(true)
      resetGame()
    }

    wsClient.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === "error") {
          setOnlineError(data.message || "Room penuh!")
          setIsOnlineConnected(false)
          wsClient?.close()
          return
        }
        if (data.type === "welcome") {
          if (data.playerId) setMyPlayerId(data.playerId)
          setMyOnlineColor(data.color)
          setPlayerColor(data.color)
          if (Array.isArray(data.players)) {
            setOnlinePlayers(data.players)
          }
          if (data.fen) {
            try {
              game.load(data.fen)
              updateStatus()
            } catch {
              // ignore
            }
          }
        } else if (data.type === "players_update") {
          if (Array.isArray(data.players)) {
            setOnlinePlayers(data.players)
          }
        } else if (data.type === "move") {
          if (data.senderId && data.senderId === myPlayerId()) {
            return // Ignore own move already executed locally
          }
          if (data.fen) {
            try {
              game.load(data.fen)
              if (data.from && data.to) {
                setLastMove({ from: data.from, to: data.to })
              }
              playSound("move")
              updateStatus()
            } catch {
              if (data.from && data.to) {
                const moveRes = game.move({
                  from: data.from,
                  to: data.to,
                  promotion: data.promotion || "q",
                })
                if (moveRes) {
                  setLastMove({ from: moveRes.from, to: moveRes.to })
                  if (moveRes.captured) playSound("capture")
                  else playSound("move")
                  updateStatus()
                }
              }
            }
          } else if (data.from && data.to) {
            const moveRes = game.move({
              from: data.from,
              to: data.to,
              promotion: data.promotion || "q",
            })
            if (moveRes) {
              setLastMove({ from: moveRes.from, to: moveRes.to })
              if (moveRes.captured) playSound("capture")
              else playSound("move")
              updateStatus()
            }
          }
        } else if (data.type === "reset") {
          resetGame()
        }
      } catch {
        // ignore
      }
    }

    wsClient.onclose = () => {
      setIsOnlineConnected(false)
    }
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

  onSettled(() => {
    const autoStart = consumePendingGameAutoStart("chess")
    const saved = getSavedGamePlayerName()
    let roomParam: string | null = null
    try {
      const params = new URLSearchParams(window.location.search)
      roomParam = params.get("room")
    } catch {
      // fallback
    }

    if ((autoStart || saved) && saved) {
      setPlayerName(saved)
      setPlayerNameInput(saved)
      setHasStarted(true)
      if (roomParam) {
        setMode("online")
        setInputRoom(roomParam)
        joinOnlineRoom(roomParam)
      } else {
        resetGame()
      }
      return
    }

    updateStatus()
    if (roomParam) {
      setMode("online")
      setInputRoom(roomParam)
    }
    setStartDialogOpen(true)
  })

  // Render board ranks and files
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"]
  const ranks = [8, 7, 6, 5, 4, 3, 2, 1]

  const displayRanks = () => (playerColor() === "b" ? [...ranks].reverse() : ranks)
  const displayFiles = () => (playerColor() === "b" ? [...files].reverse() : files)

  return (
    <div class="relative min-h-screen bg-slate-950 text-slate-100">
      <FireworksCanvas active={showFireworks()} />
      <MetaSEO
        title={locale() === "id" ? "Game Catur Real-Time vs AI & Online" : "Real-time Chess Game vs AI & Online"}
        description="Main catur online gratis di dedypry.site — Tanding lawan AI (Stockfish), Pass & Play 2P, atau Online Multiplayer real-time via WebSocket."
      />
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <main class="container-x pt-28 pb-20 sm:pt-32">
        {/* Header Breadcrumb */}
        <div class="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/games"
            class="group inline-flex items-center gap-2 text-xs font-mono text-white/60 hover:text-white transition"
          >
            ← {locale() === "id" ? "Kembali ke Arcade Games" : "Back to Arcade Games"}
          </Link>
          <span class="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
            ♟️ CHESS ARENA
          </span>
        </div>

        <div class="grid gap-8 lg:grid-cols-12">
          {/* Main Chess Board (Col 8) */}
          <div class="lg:col-span-8 flex flex-col items-center">
            {/* Top Opponent Info Bar */}
            <div class="w-full max-w-[560px] mb-2 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 backdrop-blur-sm">
              <div class="flex items-center gap-3">
                <div class="grid h-8 w-8 place-items-center rounded-xl bg-slate-800 text-lg">
                  {mode() === "ai" ? "🤖" : "👤"}
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-bold text-white">
                      {playerColor() === "w" ? blackPlayerName() : whitePlayerName()}
                    </span>
                    <span class="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {locale() === "id" ? "Skor" : "Score"}: {playerColor() === "w" ? blackScore() : whiteScore()}
                    </span>
                  </div>
                  <div class="text-[10px] text-white/50">
                    {(playerColor() === "w" ? game.turn() === "b" : game.turn() === "w")
                      ? (isAiThinking() ? "Thinking..." : "Turn Now")
                      : "Waiting..."}
                  </div>
                </div>
              </div>

              {/* Black/Top Clock */}
              <div
                class={[
                  "rounded-xl border px-3 py-1 font-mono text-sm font-bold tabular-nums transition",
                  (playerColor() === "w" ? game.turn() === "b" : game.turn() === "w")
                    ? "border-amber-400/50 bg-amber-400/10 text-amber-300 shadow-glow"
                    : "border-white/10 bg-white/5 text-white/60",
                ]}
              >
                {formatTime(playerColor() === "w" ? blackTime() : whiteTime())}
              </div>
            </div>

            {/* Online Room Info & Share Link */}
            <Show when={mode() === "online" && roomCode()}>
              <div class="w-full max-w-[560px] mb-2 flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-xs text-emerald-300">
                <span>🟢 Room: <strong class="font-mono">{roomCode()}</strong></span>
                <button
                  type="button"
                  onClick={() => {
                    const link = `${window.location.origin}/games/chess?room=${roomCode()}`
                    navigator.clipboard.writeText(link)
                    alert(locale() === "id" ? "Link room disalin! Bagikan ke lawan." : "Room link copied! Share with opponent.")
                  }}
                  class="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 font-semibold hover:bg-emerald-500/30 transition"
                >
                  🔗 {locale() === "id" ? "Salin Link Room" : "Copy Room Link"}
                </button>
              </div>
            </Show>

            {/* Evaluation & Status Bar */}
            <Show when={gameStatus()}>
              <div class="w-full max-w-[560px] mb-3 rounded-xl border border-amber-400/40 bg-amber-400/15 p-2.5 text-center text-xs font-bold text-amber-200 animate-pulse">
                {gameStatus()}
              </div>
            </Show>

            {/* The Chess Board Grid */}
            <div class="relative w-full max-w-[560px] aspect-square rounded-2xl border-2 border-white/15 bg-slate-900 shadow-2xl overflow-hidden select-none">
              <div class="grid h-full w-full grid-cols-8 grid-rows-8">
                <For each={displayRanks()}>
                  {(r) => (
                    <For each={displayFiles()}>
                      {(f) => {
                        const sq = `${f}${r}` as Square
                        const fileNum = files.indexOf(f) + 1
                        const isDarkSquare = (fileNum + r) % 2 === 0

                        const p = () => {
                          fen() // Read fen signal for reactive re-render on move
                          return game.get(sq)
                        }
                        const isSelected = () => selectedSquare() === sq
                        const isPossible = () => possibleMoves().includes(sq)
                        const isLastMove = () =>
                          lastMove()?.from === sq || lastMove()?.to === sq

                        return (
                          <button
                            type="button"
                            onClick={() => handleSquareClick(sq)}
                            class={[
                              "relative flex h-full w-full items-center justify-center transition-colors duration-150 cursor-pointer p-0.5 sm:p-1",
                              isDarkSquare
                                ? "bg-[#769656] text-[#eeeed2]"
                                : "bg-[#eeeed2] text-[#769656]",
                              isSelected() ? "!bg-[#baca44]" : "",
                              isLastMove() ? "!bg-[#aaa23a]/80" : "",
                            ]}
                          >
                            {/* Rank & File notation indicators */}
                            <Show when={f === (playerColor() === "b" ? "h" : "a")}>
                              <span
                                class={[
                                  "absolute top-0.5 left-1 text-[9px] font-mono font-bold select-none",
                                  isDarkSquare ? "text-[#eeeed2]/80" : "text-[#769656]/80",
                                ]}
                              >
                                {r}
                              </span>
                            </Show>
                            <Show when={r === (playerColor() === "b" ? 8 : 1)}>
                              <span
                                class={[
                                  "absolute bottom-0.5 right-1 text-[9px] font-mono font-bold select-none",
                                  isDarkSquare ? "text-[#eeeed2]/80" : "text-[#769656]/80",
                                ]}
                              >
                                {f}
                              </span>
                            </Show>

                            {/* Possible Legal Move Target Indicator Dot */}
                            <Show when={isPossible()}>
                              <div
                                class={[
                                  "pointer-events-none absolute z-20 rounded-full",
                                  p()
                                    ? "h-full w-full ring-4 ring-emerald-400/80 bg-emerald-400/30"
                                    : "h-3.5 w-3.5 bg-emerald-600/80 ring-2 ring-white/60",
                                ]}
                              />
                            </Show>

                            {/* Chess Piece Image */}
                            <Show when={p()}>
                              {(pc) => (
                                <img
                                  src={
                                    PIECE_SVG[
                                      `${pc().color}${pc().type.toUpperCase()}`
                                    ] ?? ""
                                  }
                                  alt={`${pc().color}${pc().type}`}
                                  draggable={false}
                                  class="relative z-10 h-full w-full object-contain pointer-events-none drop-shadow-md transition-transform duration-150 hover:scale-105"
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

            {/* Bottom Player Info Bar */}
            <div class="w-full max-w-[560px] mt-2 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 backdrop-blur-sm">
              <div class="flex items-center gap-3">
                <div class="grid h-8 w-8 place-items-center rounded-xl bg-indigo-600 text-lg">
                  👤
                </div>
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-bold text-white">
                      {playerColor() === "w" ? whitePlayerName() : blackPlayerName()}
                    </span>
                    <span class="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      {locale() === "id" ? "Skor" : "Score"}: {playerColor() === "w" ? whiteScore() : blackScore()}
                    </span>
                  </div>
                  <div class="text-[10px] text-white/50">
                    {(playerColor() === "w" ? game.turn() === "w" : game.turn() === "b")
                      ? "Turn Now"
                      : "Waiting..."}
                  </div>
                </div>
              </div>

              {/* White/Bottom Clock */}
              <div
                class={[
                  "rounded-xl border px-3 py-1 font-mono text-sm font-bold tabular-nums transition",
                  (playerColor() === "w" ? game.turn() === "w" : game.turn() === "b")
                    ? "border-amber-400/50 bg-amber-400/10 text-amber-300 shadow-glow"
                    : "border-white/10 bg-white/5 text-white/60",
                ]}
              >
                {formatTime(playerColor() === "w" ? whiteTime() : blackTime())}
              </div>
            </div>
          </div>

          {/* Right Game Control Panel (Col 4) */}
          <div class="lg:col-span-4 space-y-5">
            {/* Mode & Config Panel */}
            <div class="glass rounded-3xl p-5 border-white/10 bg-white/[0.03]">
              <h3 class="text-xs font-bold tracking-wider text-slate-400 uppercase">
                {locale() === "id" ? "Mode Permainan" : "Game Mode"}
              </h3>

              <div class="mt-3 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode("ai")
                    resetGame()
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
                    setMode("local")
                    resetGame()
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

              {/* Mode AI Specific Config */}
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
                          resetGame()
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
                          resetGame()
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
                              resetGame()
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

              {/* Online Mode Specific Config */}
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
                      {locale() === "id" ? "Pilihan Bidak (Pemain 1):" : "Preferred Piece Color (Player 1):"}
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
                        placeholder="misal: catur123"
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
                        <span>✓ Room: <span class="font-mono underline">{roomCode()}</span></span>
                        <span class="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-200">
                          {onlinePlayers().length}/2 Players
                        </span>
                      </div>
                      <div class="text-[11px] text-white/80">
                        Bidak Anda: <span class="text-amber-300 font-bold">{myOnlineColor() === "w" ? "♔ Putih (White)" : "♚ Hitam (Black)"}</span>
                      </div>
                      <div class="text-[11px] text-white/60">
                        Pemain di Room: {onlinePlayers().map((p) => `${p.name} (${p.color === "w" ? "Putih" : "Hitam"})`).join(" vs ")}
                      </div>
                    </div>
                  </Show>
                </div>
              </Show>

              {/* Time Control Config */}
              <div class="mt-4 pt-3 border-t border-white/10">
                <label class="text-[11px] font-medium text-slate-400 block mb-1.5">
                  {locale() === "id" ? "Pengaturan Waktu (Waktu Catur):" : "Time Control:"}
                </label>
                <div class="grid grid-cols-4 gap-1.5">
                  <For each={[{ l: "1m", s: 60 }, { l: "3m", s: 180 }, { l: "5m", s: 300 }, { l: "10m", s: 600 }]}>
                    {(tc) => (
                      <button
                        type="button"
                        onClick={() => {
                          setTimeControl(tc.s)
                          resetGame()
                        }}
                        class={[
                          "rounded-lg border py-1 text-center text-[11px] font-mono transition",
                          timeControl() === tc.s
                            ? "border-cyan-400 bg-cyan-400/20 text-cyan-300"
                            : "border-white/10 bg-white/5 text-white/50 hover:text-white",
                        ]}
                      >
                        {tc.l}
                      </button>
                    )}
                  </For>
                </div>
              </div>
            </div>

            {/* Game Action Buttons */}
            <div class="flex gap-2">
              <button
                type="button"
                onClick={resetGame}
                class="flex-1 rounded-2xl bg-gradient-to-r from-accent to-cyan-neon py-3 px-4 text-center text-xs font-bold text-ink-950 shadow-lg transition hover:opacity-95"
              >
                🔄 {locale() === "id" ? "Game Baru" : "New Game"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (history().length > 0) {
                    game.undo()
                    if (mode() === "ai") game.undo() // undo bot's move as well
                    setSelectedSquare(null)
                    setPossibleMoves([])
                    updateStatus()
                  }
                }}
                disabled={history().length === 0 || isGameOver()}
                class="rounded-2xl border border-white/10 bg-white/5 py-3 px-4 text-center text-xs font-bold text-white transition hover:bg-white/10 disabled:opacity-40"
              >
                ↩️ Undo
              </button>
            </div>

            {/* PGN Move History Log */}
            <div class="glass rounded-3xl p-5 border-white/10 bg-white/[0.03]">
              <div class="flex items-center justify-between mb-3">
                <h3 class="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  {locale() === "id" ? "Catatan Langkah (PGN)" : "Move History (PGN)"}
                </h3>
                <span class="text-[10px] font-mono text-white/40 truncate max-w-[140px]" title={fen()}>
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
                              <span class="text-slate-300 ml-2">{history()[idx() + 1]}</span>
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

        <GameCommentsSection gameSlug="chess" />
      </main>

      <GamePlayAgainDialog
        open={playAgainOpen()}
        onOpenChange={setPlayAgainOpen}
        title={victoryTitle()}
        subtitle={gameStatus()}
        stats={[
          {
            label: locale() === "id" ? "Skor Putih" : "White Score",
            value: String(whiteScore()),
          },
          {
            label: locale() === "id" ? "Skor Hitam" : "Black Score",
            value: String(blackScore()),
          },
        ]}
        secondaryLabel={locale() === "id" ? "Lihat Papan" : "View Board"}
        onPlayAgain={() => {
          setPlayAgainOpen(false)
          setShowFireworks(false)
          if (mode() === "online" && wsClient && wsClient.readyState === WebSocket.OPEN) {
            wsClient.send(JSON.stringify({ type: "reset" }))
          }
          resetGame()
        }}
      />

      <GameStartDialog
        open={startDialogOpen()}
        onOpenChange={setStartDialogOpen}
        gameId="chess"
        gameTitle={locale() === "id" ? "Game Catur (Chess)" : "Chess Game"}
        initialName={playerName()}
        onConfirmStart={(name) => {
          setPlayerName(name)
          setPlayerNameInput(name)
          setStartDialogOpen(false)
          setHasStarted(true)
          if (mode() === "online" && inputRoom().trim()) {
            joinOnlineRoom(inputRoom())
          } else {
            resetGame()
          }
        }}
      />

      <Footer profile={props.portfolio?.profile} />
    </div>
  )
}
