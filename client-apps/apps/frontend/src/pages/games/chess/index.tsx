import { For, Show, createEffect, createSignal, onCleanup, onSettled } from "solid-js"
import { Chess, type Square, type PieceSymbol } from "chess.js"
import { Link, type PortfolioResponse } from "@repo/libs"
import { Footer } from "../../../components/Footer.tsx"
import { Navigation } from "../../../components/Navigation.tsx"
import { MetaSEO } from "../../../components/MetaSEO.tsx"
import { GameCommentsSection } from "../components/GameCommentsSection.tsx"
import { GameHowToPlaySection } from "../components/GameHowToPlaySection.tsx"
import { GamePlayAgainDialog } from "../components/GamePlayAgainDialog.tsx"
import {
  GameStartDialog,
  consumePendingGameAutoStart,
  getSavedGamePlayerName,
} from "../components/GameStartDialog.tsx"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import {
  generateOnlineRoomCode,
  getOrCreateFirebasePlayerId,
  loadFirebaseGameSession,
  registerFirebaseChessPlayer,
  saveFirebaseGameSession,
  subscribeFirebaseChessRoom,
  updateFirebaseChessRoom,
  type FirebasePlayer,
} from "../../../lib/firebaseService.ts"
import { Chess2dBoard } from "./components/Chess2dBoard.tsx"

interface ChessSavedSession {
  mode: GameMode
  aiDiff: AiDifficulty
  playerColor: "w" | "b"
  timeControl: number
  fen: string
  history?: string[]
  lastMove?: { from: Square; to: Square } | null
  whiteTime: number
  blackTime: number
  whiteScore: number
  blackScore: number
  roomCode?: string
}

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
          lastMove: lastMoveRef,
          whiteScore: newWhiteScore,
          blackScore: newBlackScore,
          winnerColor,
          isGameOver: true,
        },
        "chess_rooms"
      ).finally(() => {
        pendingRoomScoreSync = false
      })
    }

    persistChessSession()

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
  const [onlinePlayers, setOnlinePlayers] = createSignal<FirebasePlayer[]>([])
  let isHydratingSession = false

  // Timer / Clock state (in seconds)
  // Timer / Clock state (untimed mode)
  const [timeControl, setTimeControl] = createSignal<number>(0)
  const [whiteTime, setWhiteTime] = createSignal<number>(0)
  const [blackTime, setBlackTime] = createSignal<number>(0)
  const timerInterval: ReturnType<typeof setInterval> | null = null

  const persistChessSession = (overrideMode?: GameMode, overrideColor?: "w" | "b", overrideDiff?: AiDifficulty) => {
    if (isHydratingSession) return
    const activeMode = overrideMode ?? mode()
    void saveFirebaseGameSession<ChessSavedSession>("chess", {
      mode: activeMode,
      aiDiff: overrideDiff ?? aiDiff(),
      playerColor: overrideColor ?? playerColor(),
      timeControl: 0,
      fen: game.fen(),
      history: game.history(),
      lastMove: lastMoveRef,
      whiteTime: 0,
      blackTime: 0,
      whiteScore: activeMode === "online" ? 0 : whiteScoreRef,
      blackScore: activeMode === "online" ? 0 : blackScoreRef,
      roomCode: roomCode(),
    })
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

  // Format Timer mm:ss
  const formatTime = (secs: number) => {
    if (timeControl() <= 0 || secs <= 0) return "∞"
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
  const updateStatus = (fallbackHistory?: string[], isFromFirebaseRestore?: boolean) => {
    setFen(game.fen())
    const currentHist = game.history()
    setHistory(currentHist.length > 0 ? currentHist : (fallbackHistory ?? []))

    if (game.isCheckmate()) {
      if (!isGameOver()) {
        setIsGameOver(true)
        const winnerColor: "w" | "b" = game.turn() === "w" ? "b" : "w"
        const winnerName = winnerColor === "w" ? (locale() === "id" ? "Putih" : "White") : (locale() === "id" ? "Hitam" : "Black")
        setGameStatus(locale() === "id" ? `Skakmat! ${winnerName} Menang! 🎉` : `Checkmate! ${winnerName} Wins! 🎉`)
        playSound("gameover")
        if (!isFromFirebaseRestore) {
          triggerVictory(winnerColor)
        }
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
      setIsGameOver(false)
      setGameStatus("")
    }
  }

  const restoreBoardState = (
    targetFen: string,
    savedHistory?: string[],
    savedLastMove?: { from: Square; to: Square } | null,
  ) => {
    let replayed = false
    if (savedHistory && savedHistory.length > 0) {
      try {
        game.reset()
        for (const san of savedHistory) {
          game.move(san)
        }
        if (game.fen() === targetFen) {
          replayed = true
        }
      } catch {
        replayed = false
      }
    }
    if (!replayed) {
      try {
        game.load(targetFen)
      } catch {
        game.reset()
      }
    }
    updateLastMove(savedLastMove ?? null)
    updateStatus(savedHistory, true)
  }

  // Reset Game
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
      void updateFirebaseChessRoom(roomCode(), {
        fen: game.fen(),
        history: [],
        lastMove: null,
        whiteScore: whiteScoreRef,
        blackScore: blackScoreRef,
        isGameOver: false,
        winnerColor: null,
      })
    }
    persistChessSession(activeMode, activeColor, opts?.nextDiff)

    // If AI is White, trigger AI move
    if (activeMode === "ai" && activeColor === "b") {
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
        updateLastMove({ from: moveRes.from, to: moveRes.to })
        if (moveRes.captured) playSound("capture")
        else playSound("move")
        updateStatus()
        persistChessSession()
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
          updateLastMove({ from: moveRes.from, to: moveRes.to })
          setSelectedSquare(null)
          setPossibleMoves([])

          if (moveRes.captured) playSound("capture")
          else playSound("move")

          updateStatus()

          // Sync to Firebase RTDB (only if game is not over; if game is over, triggerVictory synced it)
          if (mode() === "online" && roomCode() && !game.isGameOver()) {
            void updateFirebaseChessRoom(roomCode(), {
              fen: game.fen(),
              history: game.history(),
              lastMove: lastMoveRef,
              whiteScore: whiteScoreRef,
              blackScore: blackScoreRef,
            })
          }
          persistChessSession()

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

  let unsubscribeFirebase: (() => void) | null = null

  // Setup Online Multiplayer via Firebase Realtime Database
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
        "chess_rooms",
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
        restoreBoardState(
          room.fen,
          room.history,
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
    persistChessSession("online", assignedColor)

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
          restoreBoardState(
            roomData.fen,
            roomData.history,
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
          setGameStatus(
            locale() === "id"
              ? `Skakmat! ${winnerLabel} Menang! 🎉`
              : `Checkmate! ${winnerLabel} Wins! 🎉`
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
      "chess_rooms",
    )
  }

  const whitePlayerName = () => {
    if (mode() === "online") {
      const p = onlinePlayers().find((x) => x.color === "w")
      if (p) return `${p.name} (Putih)`
      if (myOnlineColor() === "w") return `${playerNameInput() || "Anda"} (Putih)`
      return "Menunggu Pemain Putih..."
    }
    if (mode() === "ai") {
      return playerColor() === "w"
        ? `${playerNameInput() || (locale() === "id" ? "Anda" : "You")} (Putih)`
        : `Bot Computer (${aiDiff().toUpperCase()})`
    }
    return `${playerNameInput() || "Player 1"} (Putih)`
  }

  const blackPlayerName = () => {
    if (mode() === "online") {
      const p = onlinePlayers().find((x) => x.color === "b")
      if (p) return `${p.name} (Hitam)`
      if (myOnlineColor() === "b") return `${playerNameInput() || "Anda"} (Hitam)`
      return "Menunggu Pemain Hitam..."
    }
    if (mode() === "ai") {
      return playerColor() === "b"
        ? `${playerNameInput() || (locale() === "id" ? "Anda" : "You")} (Hitam)`
        : `Bot Computer (${aiDiff().toUpperCase()})`
    }
    return `${playerNameInput() || "Player 2"} (Hitam)`
  }

  let hasRestoredSession = false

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

    setMyPlayerId(getOrCreateFirebasePlayerId())

    void (async () => {
      isHydratingSession = true
      const session = await loadFirebaseGameSession<ChessSavedSession>("chess")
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
        if (!targetRoom) {
          updateWhiteScore(session.whiteScore ?? 0)
          updateBlackScore(session.blackScore ?? 0)
          if (session.fen) {
            restoreBoardState(session.fen, session.history, session.lastMove)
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
          return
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
          return
        }
      }

      if (targetRoom) {
        setMode("online")
        setInputRoom(targetRoom)
      }
      setStartDialogOpen(true)
    })()
  })

  return (
    <div class="relative min-h-screen bg-slate-950 text-slate-100">
      <FireworksCanvas active={showFireworks()} />
      <MetaSEO
        title={locale() === "id" ? "Game Catur Real-Time vs AI & Online" : "Real-time Chess Game vs AI & Online"}
        description="Main catur online gratis di dedypry.site — Tanding lawan AI (Stockfish), Pass & Play 2P, atau Online Multiplayer real-time via Firebase Realtime Database."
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
                  <div class="text-[10px] font-bold text-white/70">
                    {(playerColor() === "w" ? game.turn() === "b" : game.turn() === "w")
                      ? (isAiThinking() ? "🤖 AI Berpikir..." : "🟢 Giliran Lawan Jalan")
                      : "⏳ Menunggu Langkah Anda..."}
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
                <Show when={onlinePlayers().length < 2}>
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
                </Show>
              </div>
            </Show>

            {/* Evaluation & Status Bar */}
            <Show when={gameStatus()}>
              <div class="w-full max-w-[560px] mb-3 rounded-xl border border-amber-400/40 bg-amber-400/15 p-2.5 text-center text-xs font-bold text-amber-200 animate-pulse">
                {gameStatus()}
              </div>
            </Show>

            {/* The Chess Board Grid */}
            <Chess2dBoard
              fen={fen()}
              orientation={playerColor()}
              selectedSquare={selectedSquare()}
              possibleMoves={possibleMoves()}
              lastMove={lastMove()}
              getPiece={(sq) => game.get(sq)}
              onSquareClick={handleSquareClick}
            />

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
                  <div class="text-[10px] font-bold text-white/70">
                    {(playerColor() === "w" ? game.turn() === "w" : game.turn() === "b")
                      ? "🟢 Giliran Anda Jalan!"
                      : "⏳ Menunggu Langkah Lawan..."}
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

                  <button
                    type="button"
                    onClick={() => {
                      const code = generateOnlineRoomCode()
                      setInputRoom(code)
                      void joinOnlineRoom(code)
                    }}
                    class="w-full cursor-pointer rounded-xl bg-linear-to-r from-amber-400 via-orange-400 to-rose-400 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:opacity-95"
                  >
                    ✨{" "}
                    {locale() === "id" ? "Buat Room Baru" : "Create New Room"}
                  </button>

                  <div class="flex items-center gap-2 text-[10px] text-white/40">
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
                      if (inputRoom().trim()) {
                        void joinOnlineRoom(inputRoom())
                      }
                    }}
                    class="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      maxlength={16}
                      placeholder={
                        locale() === "id"
                          ? "Kode room (misal: CHESS)"
                          : "Room code (e.g. CHESS)"
                      }
                      value={inputRoom()}
                      onInput={(e) =>
                        setInputRoom(e.currentTarget.value.toUpperCase())
                      }
                      class="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs font-bold tracking-wider text-white uppercase focus:border-accent focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!inputRoom().trim()}
                      class="cursor-pointer rounded-xl bg-accent px-4 py-2 text-xs font-bold text-ink-950 hover:opacity-95 disabled:opacity-40"
                    >
                      {locale() === "id" ? "Gabung" : "Join"}
                    </button>
                  </form>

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
            </div>

            {/* Game Action Buttons */}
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
                    persistChessSession()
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

        <GameHowToPlaySection gameId="chess" />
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
            void joinOnlineRoom(inputRoom())
          } else if (hasRestoredSession) {
            startTimer()
            persistChessSession()
          } else {
            resetGame()
          }
        }}
      />

      <Footer profile={props.portfolio?.profile} />
    </div>
  )
}
