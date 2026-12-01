import { For, Show, createEffect, createMemo, createSignal, onCleanup, onSettled } from "solid-js"
import { Link, type PortfolioResponse } from "@repo/libs"
import { Button } from "@repo/ui"
import { Footer } from "../../../components/Footer.tsx"
import { MetaSEO } from "../../../components/MetaSEO.tsx"
import { Navigation } from "../../../components/Navigation.tsx"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import {
  loadFirebaseGameSession,
  saveFirebaseGameSession,
} from "../../../lib/firebaseService.ts"
import { GameCommentsSection } from "../components/GameCommentsSection.tsx"
import { GameHowToPlaySection } from "../components/GameHowToPlaySection.tsx"
import { GamePlayAgainDialog } from "../components/GamePlayAgainDialog.tsx"
import {
  GameStartDialog,
  consumePendingGameAutoStart,
  getSavedGamePlayerName,
} from "../components/GameStartDialog.tsx"
import {
  Sudoku3dBoard,
  type SudokuCameraPreset,
  type SudokuTheme,
} from "./components/Sudoku3dBoard.tsx"
import {
  SUDOKU_DIFFICULTY_CONFIG,
  cloneGrid,
  cloneNotesGrid,
  createEmptyNotesGrid,
  findSudokuConflicts,
  generateSudokuPuzzle,
  getSmartSudokuHint,
  isSudokuSolved,
  type SudokuCellCoord,
  type SudokuDifficulty,
} from "./sudokuEngine.ts"

interface GamesSudokuPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

interface SudokuHistoryEntry {
  grid: number[][]
  notes: number[][][]
}

interface SudokuSavedSession {
  difficulty: SudokuDifficulty
  gridJson: string
  solutionJson: string
  givensJson: string
  notesJson: string
  undoJson: string
  hintsLeft: number
  mistakes: number
  score: number
  elapsedSeconds: number
  isSolved: boolean
  theme3d: SudokuTheme
  cameraPreset: SudokuCameraPreset
}

function FireworksCanvas(props: { active: boolean }) {
  let canvasRef: HTMLCanvasElement | undefined

  createEffect(
    () => props.active,
    (active) => {
      if (!active || !canvasRef) return
      const canvas = canvasRef
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      let animationFrameId = 0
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
        "#38bdf8",
        "#818cf8",
        "#34d399",
        "#fbbf24",
        "#f472b6",
        "#ffffff",
      ]

      function createFirework() {
        const x = Math.random() * Math.max(200, canvas.width - 200) + 100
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
        for (let i = 0; i < 72; i++) {
          const angle = Math.random() * Math.PI * 2
          const speed = Math.random() * 7.5 + 2
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            alpha: 1,
            decay: Math.random() * 0.016 + 0.01,
            radius: Math.random() * 2.8 + 1.8,
          })
        }
      }

      createFirework()
      createFirework()
      const launchTimer = setInterval(() => {
        if (Math.random() > 0.22) createFirework()
      }, 380)

      function loop() {
        ctx!.clearRect(0, 0, canvas.width, canvas.height)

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
    },
  )

  return (
    <canvas
      ref={canvasRef}
      class={`pointer-events-none fixed inset-0 z-50 ${!props.active ? "hidden" : ""}`}
    />
  )
}

function playSudokuSound(type: "place" | "note" | "error" | "hint" | "win") {
  if (typeof window === "undefined") return
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    const now = ctx.currentTime
    if (type === "place") {
      osc.type = "sine"
      osc.frequency.setValueAtTime(440, now)
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.08)
      gain.gain.setValueAtTime(0.14, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.09)
      osc.start(now)
      osc.stop(now + 0.09)
    } else if (type === "note") {
      osc.type = "triangle"
      osc.frequency.setValueAtTime(640, now)
      gain.gain.setValueAtTime(0.08, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.06)
      osc.start(now)
      osc.stop(now + 0.06)
    } else if (type === "error") {
      osc.type = "sawtooth"
      osc.frequency.setValueAtTime(210, now)
      osc.frequency.linearRampToValueAtTime(140, now + 0.16)
      gain.gain.setValueAtTime(0.11, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.17)
      osc.start(now)
      osc.stop(now + 0.17)
    } else if (type === "hint") {
      osc.type = "sine"
      osc.frequency.setValueAtTime(523, now)
      osc.frequency.setValueAtTime(659, now + 0.08)
      gain.gain.setValueAtTime(0.14, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.2)
      osc.start(now)
      osc.stop(now + 0.2)
    } else {
      osc.type = "triangle"
      osc.frequency.setValueAtTime(523, now)
      osc.frequency.setValueAtTime(659, now + 0.1)
      osc.frequency.setValueAtTime(784, now + 0.2)
      gain.gain.setValueAtTime(0.18, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.42)
      osc.start(now)
      osc.stop(now + 0.42)
    }
  } catch {
    // AudioContext unavailable
  }
}

export function GamesSudokuPage(props: GamesSudokuPageProps) {
  const { locale } = useFrontendI18n()

  const initialPuzzle = generateSudokuPuzzle("medium")

  const [difficulty, setDifficulty] = createSignal<SudokuDifficulty>("medium")
  const [grid, setGrid] = createSignal<number[][]>(
    cloneGrid(initialPuzzle.puzzle),
  )
  const [solution, setSolution] = createSignal<number[][]>(
    cloneGrid(initialPuzzle.solution),
  )
  const [givens, setGivens] = createSignal<boolean[][]>(
    initialPuzzle.givens.map((row) => [...row]),
  )
  const [notes, setNotes] = createSignal<number[][][]>(createEmptyNotesGrid())
  const [undoStack, setUndoStack] = createSignal<SudokuHistoryEntry[]>([])

  const [selectedCell, setSelectedCell] = createSignal<SudokuCellCoord | null>(
    null,
  )
  const [hintCell, setHintCell] = createSignal<SudokuCellCoord | null>(null)
  const [hintMessage, setHintMessage] = createSignal<string | null>(null)

  const [notesMode, setNotesMode] = createSignal(false)
  const [hintsLeft, setHintsLeft] = createSignal(3)
  const [mistakes, setMistakes] = createSignal(0)
  const [score, setScore] = createSignal(0)
  const [elapsedSeconds, setElapsedSeconds] = createSignal(0)
  const [isSolved, setIsSolved] = createSignal(false)

  const [theme3d, setTheme3d] = createSignal<SudokuTheme>("royal")
  const [cameraPreset, setCameraPreset] =
    createSignal<SudokuCameraPreset>("perspective")
  const [resetCameraTrigger, setResetCameraTrigger] = createSignal(0)

  const [playerName, setPlayerName] = createSignal(getSavedGamePlayerName())
  const [hasConfirmedPlayer, setHasConfirmedPlayer] = createSignal(false)
  const [startDialogOpen, setStartDialogOpen] = createSignal(false)

  const [playAgainOpen, setPlayAgainOpen] = createSignal(false)
  const [showFireworks, setShowFireworks] = createSignal(false)
  const [isFullscreen, setIsFullscreen] = createSignal(false)

  let arenaContainerRef: HTMLDivElement | undefined
  let isHydratingSudoku = false

  const persistSudokuSession = () => {
    if (isHydratingSudoku) return
    void saveFirebaseGameSession<SudokuSavedSession>("sudoku", {
      difficulty: difficulty(),
      gridJson: JSON.stringify(grid()),
      solutionJson: JSON.stringify(solution()),
      givensJson: JSON.stringify(givens()),
      notesJson: JSON.stringify(notes()),
      undoJson: JSON.stringify(undoStack().slice(-25)),
      hintsLeft: hintsLeft(),
      mistakes: mistakes(),
      score: score(),
      elapsedSeconds: elapsedSeconds(),
      isSolved: isSolved(),
      theme3d: theme3d(),
      cameraPreset: cameraPreset(),
    })
  }

  const conflicts = createMemo(() => findSudokuConflicts(grid()))

  const filledCount = createMemo(() => {
    let count = 0
    for (const row of grid()) {
      for (const v of row) {
        if (v !== 0) count++
      }
    }
    return count
  })

  const remainingCounts = createMemo(() => {
    const counts = Array<number>(10).fill(9)
    for (const row of grid()) {
      for (const v of row) {
        if (v >= 1 && v <= 9) {
          counts[v] = Math.max(0, (counts[v] ?? 9) - 1)
        }
      }
    }
    return counts
  })

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60)
    const rem = secs % 60
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`
  }

  const startNewPuzzle = (nextDiff: SudokuDifficulty = difficulty()) => {
    const next = generateSudokuPuzzle(nextDiff)
    setDifficulty(nextDiff)
    setGrid(cloneGrid(next.puzzle))
    setSolution(cloneGrid(next.solution))
    setGivens(next.givens.map((r) => [...r]))
    setNotes(createEmptyNotesGrid())
    setUndoStack([])
    setSelectedCell(null)
    setHintCell(null)
    setHintMessage(null)
    setHintsLeft(3)
    setMistakes(0)
    setScore(0)
    setElapsedSeconds(0)
    setIsSolved(false)
    setShowFireworks(false)
    setPlayAgainOpen(false)
    persistSudokuSession()
  }

  const handleVictory = () => {
    const timeBonus = Math.max(0, 600 - elapsedSeconds())
    const mult = SUDOKU_DIFFICULTY_CONFIG[difficulty()].scoreMultiplier
    setScore((s) => Math.round(s + timeBonus * mult))
    setIsSolved(true)
    setShowFireworks(true)
    setPlayAgainOpen(true)
    playSudokuSound("win")
    persistSudokuSession()
  }

  const pushHistory = () => {
    setUndoStack((prev) => [
      ...prev.slice(-49),
      {
        grid: cloneGrid(grid()),
        notes: cloneNotesGrid(notes()),
      },
    ])
  }

  const clearPeerNotes = (
    notesGrid: number[][][],
    row: number,
    col: number,
    digit: number,
  ) => {
    const boxR = Math.floor(row / 3) * 3
    const boxC = Math.floor(col / 3) * 3
    for (let i = 0; i < 9; i++) {
      notesGrid[row]![i] = notesGrid[row]![i]!.filter((n) => n !== digit)
      notesGrid[i]![col] = notesGrid[i]![col]!.filter((n) => n !== digit)
    }
    for (let r = boxR; r < boxR + 3; r++) {
      for (let c = boxC; c < boxC + 3; c++) {
        notesGrid[r]![c] = notesGrid[r]![c]!.filter((n) => n !== digit)
      }
    }
  }

  const handleNumberInput = (digit: number) => {
    if (!hasConfirmedPlayer()) {
      setStartDialogOpen(true)
      return
    }
    if (isSolved()) return

    const sel = selectedCell()
    if (!sel) return
    if (givens()[sel.row]?.[sel.col]) return

    if (notesMode()) {
      if (grid()[sel.row]![sel.col] !== 0) return
      pushHistory()
      const nextNotes = cloneNotesGrid(notes())
      const current = nextNotes[sel.row]![sel.col]!
      if (current.includes(digit)) {
        nextNotes[sel.row]![sel.col] = current.filter((n) => n !== digit)
      } else {
        nextNotes[sel.row]![sel.col] = [...current, digit].sort(
          (a, b) => a - b,
        )
      }
      setNotes(nextNotes)
      setHintCell(null)
      setHintMessage(null)
      playSudokuSound("note")
      persistSudokuSession()
      return
    }

    const currentVal = grid()[sel.row]![sel.col]!
    if (currentVal === digit) return

    pushHistory()
    const nextGrid = cloneGrid(grid())
    const nextNotes = cloneNotesGrid(notes())
    nextGrid[sel.row]![sel.col] = digit
    nextNotes[sel.row]![sel.col] = []
    clearPeerNotes(nextNotes, sel.row, sel.col, digit)

    setGrid(nextGrid)
    setNotes(nextNotes)
    setHintCell(null)
    setHintMessage(null)

    const targetVal = solution()[sel.row]![sel.col]!
    const mult = SUDOKU_DIFFICULTY_CONFIG[difficulty()].scoreMultiplier
    if (digit !== targetVal) {
      setMistakes((m) => m + 1)
      setScore((s) => Math.max(0, s - 50))
      playSudokuSound("error")
    } else {
      setScore((s) => Math.round(s + 100 * mult))
      playSudokuSound("place")
    }

    if (isSudokuSolved(nextGrid, solution())) {
      handleVictory()
    } else {
      persistSudokuSession()
    }
  }

  const handleErase = () => {
    if (!hasConfirmedPlayer() || isSolved()) return
    const sel = selectedCell()
    if (!sel) return
    if (givens()[sel.row]?.[sel.col]) return

    const hasVal = grid()[sel.row]![sel.col] !== 0
    const hasNotes = notes()[sel.row]![sel.col]!.length > 0
    if (!hasVal && !hasNotes) return

    pushHistory()
    const nextGrid = cloneGrid(grid())
    const nextNotes = cloneNotesGrid(notes())
    nextGrid[sel.row]![sel.col] = 0
    nextNotes[sel.row]![sel.col] = []
    setGrid(nextGrid)
    setNotes(nextNotes)
    setHintCell(null)
    setHintMessage(null)
    playSudokuSound("note")
    persistSudokuSession()
  }

  const handleUndo = () => {
    if (!hasConfirmedPlayer() || isSolved()) return
    const stack = undoStack()
    if (stack.length === 0) return
    const last = stack[stack.length - 1]!
    setUndoStack(stack.slice(0, -1))
    setGrid(cloneGrid(last.grid))
    setNotes(cloneNotesGrid(last.notes))
    setHintCell(null)
    setHintMessage(null)
    playSudokuSound("note")
    persistSudokuSession()
  }

  const handleSmartHint = () => {
    if (!hasConfirmedPlayer()) {
      setStartDialogOpen(true)
      return
    }
    if (isSolved() || hintsLeft() <= 0) return

    const hint = getSmartSudokuHint(grid(), solution())
    if (!hint) return

    pushHistory()
    const nextGrid = cloneGrid(grid())
    const nextNotes = cloneNotesGrid(notes())
    nextGrid[hint.row]![hint.col] = hint.value
    nextNotes[hint.row]![hint.col] = []
    clearPeerNotes(nextNotes, hint.row, hint.col, hint.value)

    setGrid(nextGrid)
    setNotes(nextNotes)
    setSelectedCell({ row: hint.row, col: hint.col })
    setHintCell({ row: hint.row, col: hint.col })
    setHintsLeft((h) => h - 1)

    const strategyText =
      locale() === "id"
        ? hint.strategy === "naked_single"
          ? `Hint (Naked Single): Kotak R${hint.row + 1}C${hint.col + 1} hanya menyisakan angka ${hint.value}.`
          : hint.strategy === "hidden_single"
            ? `Hint (Hidden Single): Angka ${hint.value} hanya bisa ditempatkan di R${hint.row + 1}C${hint.col + 1}.`
            : `Hint: Mengisi angka ${hint.value} pada R${hint.row + 1}C${hint.col + 1}.`
        : hint.strategy === "naked_single"
          ? `Hint (Naked Single): Cell R${hint.row + 1}C${hint.col + 1} only allows ${hint.value}.`
          : hint.strategy === "hidden_single"
            ? `Hint (Hidden Single): ${hint.value} uniquely fits in R${hint.row + 1}C${hint.col + 1}.`
            : `Hint: Revealed ${hint.value} at R${hint.row + 1}C${hint.col + 1}.`

    setHintMessage(strategyText)
    playSudokuSound("hint")

    if (isSudokuSolved(nextGrid, solution())) {
      handleVictory()
    } else {
      persistSudokuSession()
    }
  }

  const toggleFullscreen = async () => {
    const el = arenaContainerRef
    if (!el) return

    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void>
      webkitFullscreenElement?: Element | null
    }
    const target = el as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>
    }

    const activeDomFs = Boolean(
      document.fullscreenElement || doc.webkitFullscreenElement,
    )

    if (activeDomFs) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen()
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen()
        }
      } catch {
        // ignore exit error
      }
      setIsFullscreen(false)
      setTimeout(() => window.dispatchEvent(new Event("resize")), 60)
      return
    }

    if (isFullscreen()) {
      setIsFullscreen(false)
      setTimeout(() => window.dispatchEvent(new Event("resize")), 60)
      return
    }

    try {
      if (target.requestFullscreen) {
        await target.requestFullscreen()
      } else if (target.webkitRequestFullscreen) {
        await target.webkitRequestFullscreen()
      }
      setIsFullscreen(true)
    } catch {
      setIsFullscreen(true)
    }
    setTimeout(() => window.dispatchEvent(new Event("resize")), 80)
  }

  onSettled(() => {
    const autoStart = consumePendingGameAutoStart("sudoku")
    const saved = getSavedGamePlayerName()
    if ((autoStart || saved) && saved) {
      setPlayerName(saved)
      setHasConfirmedPlayer(true)
    } else {
      setStartDialogOpen(true)
    }

    void (async () => {
      isHydratingSudoku = true
      const session =
        await loadFirebaseGameSession<SudokuSavedSession>("sudoku")
      if (session && session.gridJson && session.solutionJson && session.givensJson) {
        try {
          const parsedGrid = JSON.parse(session.gridJson) as number[][]
          const parsedSol = JSON.parse(session.solutionJson) as number[][]
          const parsedGivens = JSON.parse(session.givensJson) as boolean[][]
          const parsedNotes = session.notesJson
            ? (JSON.parse(session.notesJson) as number[][][])
            : createEmptyNotesGrid()
          const parsedUndo = session.undoJson
            ? (JSON.parse(session.undoJson) as SudokuHistoryEntry[])
            : []

          if (parsedGrid.length === 9 && parsedSol.length === 9) {
            setDifficulty(session.difficulty ?? "medium")
            setGrid(parsedGrid)
            setSolution(parsedSol)
            setGivens(parsedGivens)
            setNotes(parsedNotes)
            setUndoStack(parsedUndo)
            setHintsLeft(session.hintsLeft ?? 3)
            setMistakes(session.mistakes ?? 0)
            setScore(session.score ?? 0)
            setElapsedSeconds(session.elapsedSeconds ?? 0)
            setIsSolved(Boolean(session.isSolved))
            if (session.theme3d) setTheme3d(session.theme3d)
            if (session.cameraPreset) setCameraPreset(session.cameraPreset)
          }
        } catch {
          // ignore malformed stored session
        }
      } else {
        isHydratingSudoku = false
        persistSudokuSession()
        return
      }
      isHydratingSudoku = false
    })()

    let tickCount = 0
    const timer = setInterval(() => {
      if (hasConfirmedPlayer() && !isSolved() && !isHydratingSudoku) {
        setElapsedSeconds((t) => t + 1)
        tickCount++
        if (tickCount % 5 === 0) {
          persistSudokuSession()
        }
      }
    }, 1000)

    const handleFullscreenChange = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null
      }
      const fsEl = document.fullscreenElement || doc.webkitFullscreenElement
      if (!fsEl) {
        setIsFullscreen(false)
      } else if (arenaContainerRef && fsEl === arenaContainerRef) {
        setIsFullscreen(true)
      }
      setTimeout(() => window.dispatchEvent(new Event("resize")), 60)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return
      }

      if (e.key === "Escape") {
        const doc = document as Document & {
          webkitFullscreenElement?: Element | null
        }
        if (
          isFullscreen() &&
          !document.fullscreenElement &&
          !doc.webkitFullscreenElement
        ) {
          setIsFullscreen(false)
          setTimeout(() => window.dispatchEvent(new Event("resize")), 60)
        }
        return
      }

      if (!hasConfirmedPlayer() || isSolved() || startDialogOpen() || playAgainOpen()) {
        return
      }

      if (/^[1-9]$/.test(e.key)) {
        e.preventDefault()
        handleNumberInput(Number(e.key))
        return
      }

      if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        e.preventDefault()
        handleErase()
        return
      }

      if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault()
        setNotesMode((v) => !v)
        return
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault()
        handleUndo()
        return
      }

      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        e.preventDefault()
        const cur = selectedCell() ?? { row: 0, col: 0 }
        const dr = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0
        const dc = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0
        setSelectedCell({
          row: (cur.row + dr + 9) % 9,
          col: (cur.col + dc + 9) % 9,
        })
      }
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange)
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      clearInterval(timer)
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange,
      )
      window.removeEventListener("keydown", handleKeyDown)
    }
  })

  const difficultyLabel = (d: SudokuDifficulty) =>
    locale() === "id"
      ? SUDOKU_DIFFICULTY_CONFIG[d].idLabel
      : SUDOKU_DIFFICULTY_CONFIG[d].label

  return (
    <div class="relative min-h-screen overflow-x-hidden bg-surface-950 text-slate-100">
      <MetaSEO
        title={
          locale() === "id"
            ? "Sudoku 3D Challenge - Mini Games | Dedy Pry"
            : "3D Sudoku Challenge - Mini Games | Dedy Pry"
        }
        description={
          locale() === "id"
            ? "Mainkan Sudoku 3D interaktif berbasis Babylon.js dengan mode Pencil Notes, Hint Cerdas, dan tingkat kesulitan Easy hingga Master."
            : "Play interactive 3D Babylon.js Sudoku with Pencil Notes, Smart Hints, and Easy to Master difficulty levels."
        }
      />
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <FireworksCanvas active={showFireworks()} />

      <main class="mx-auto max-w-6xl px-4 pb-20 pt-24 sm:px-6 lg:px-8">
        {/* Header Bar */}
        <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div class="mb-1 flex items-center gap-2">
              <Link
                href="/games"
                class="text-xs font-medium text-sky-400 transition hover:text-sky-300"
              >
                ← {locale() === "id" ? "Kembali ke Daftar Game" : "Back to Games"}
              </Link>
              <span class="rounded-full border border-sky-400/35 bg-sky-400/15 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-sky-300">
                3D WEBGL SUDOKU
              </span>
            </div>
            <h1 class="font-display text-2xl font-bold text-white sm:text-3xl">
              🧩{" "}
              {locale() === "id" ? "Sudoku 3D Challenge" : "3D Sudoku Challenge"}
            </h1>
            <p class="mt-1 text-xs text-slate-400">
              {locale() === "id"
                ? "Putar papan 360°, ketuk kotak untuk memilih, dan susun balok angka 1–9."
                : "Orbit the 3D board 360°, tap any cell to select, and place keycap digits 1–9."}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => startNewPuzzle()}
              class="border-white/15 bg-white/5 text-white hover:bg-white/10"
            >
              🎲 {locale() === "id" ? "Puzzle Baru" : "New Puzzle"}
            </Button>
          </div>
        </div>

        {/* Main 12-Col Grid */}
        <div class="grid gap-6 lg:grid-cols-12">
          {/* Left 3D Arena (Col 8) */}
          <div
            ref={arenaContainerRef}
            class={
              isFullscreen()
                ? "fixed inset-0 z-50 flex flex-col bg-[#141417] p-3 sm:p-5"
                : "flex flex-col lg:col-span-8"
            }
          >
            {/* Top HUD Bar */}
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5">
              <div class="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setStartDialogOpen(true)}
                  title={locale() === "id" ? "Ubah nama pemain" : "Change player name"}
                  class="cursor-pointer rounded-lg border border-sky-400/35 bg-sky-400/15 px-2.5 py-1 text-xs font-bold text-sky-200 transition hover:bg-sky-400/25"
                >
                  👤 {playerName() || (locale() === "id" ? "Pemain" : "Player")}
                </button>
                <span class="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-slate-200">
                  🎯 {filledCount()}/81
                </span>
                <span
                  class={`rounded-lg border px-2.5 py-1 font-mono text-xs ${
                    mistakes() > 0
                      ? "border-rose-400/40 bg-rose-500/15 text-rose-300"
                      : "border-white/10 bg-white/5 text-slate-300"
                  }`}
                >
                  ⚠️ {locale() === "id" ? "Salah" : "Mistakes"}: {mistakes()}
                </span>
                <span class="rounded-lg border border-amber-400/35 bg-amber-400/10 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
                  ★ {score()}
                </span>
              </div>

              <div class="rounded-xl border border-sky-400/40 bg-sky-400/10 px-3 py-1 font-mono text-sm font-bold tabular-nums text-sky-300">
                ⏱ {formatTime(elapsedSeconds())}
              </div>
            </div>

            {/* Hint / Conflict Status Banner */}
            <Show when={hintMessage() || conflicts().size > 0}>
              <div
                class={`mb-3 rounded-xl border px-3 py-2 text-center text-xs font-semibold ${
                  hintMessage()
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                    : "border-rose-400/40 bg-rose-500/15 text-rose-200"
                }`}
              >
                {hintMessage()
                  ? `💡 ${hintMessage()}`
                  : locale() === "id"
                    ? `⚠️ Terdeteksi ${conflicts().size} kotak konflik angka ganda.`
                    : `⚠️ ${conflicts().size} conflicting cell(s) detected.`}
              </div>
            </Show>

            {/* 3D Camera & Theme Toolbar */}
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCameraPreset("perspective")}
                  class={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    cameraPreset() === "perspective"
                      ? "border-sky-400 bg-sky-400/20 text-sky-200"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white"
                  }`}
                >
                  🎥 3D Orbit
                </button>
                <button
                  type="button"
                  onClick={() => setCameraPreset("top")}
                  class={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    cameraPreset() === "top"
                      ? "border-sky-400 bg-sky-400/20 text-sky-200"
                      : "border-white/10 bg-white/5 text-white/60 hover:text-white"
                  }`}
                >
                  📐 {locale() === "id" ? "Tampak Atas" : "Top View"}
                </button>
                <button
                  type="button"
                  onClick={() => setResetCameraTrigger((n) => n + 1)}
                  class="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  🧭 {locale() === "id" ? "Reset Kamera" : "Reset Camera"}
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <For
                  each={[
                    { id: "royal" as const, label: "💎 Slate" },
                    { id: "classic" as const, label: "🪵 Wood" },
                    { id: "cyber" as const, label: "⚡ Cyber" },
                  ]}
                >
                  {(item) => (
                    <button
                      type="button"
                      onClick={() => setTheme3d(item.id)}
                      class={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        theme3d() === item.id
                          ? "border-cyan-400 bg-cyan-400/20 text-cyan-200"
                          : "border-white/10 bg-white/5 text-white/60 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  )}
                </For>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  class={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    isFullscreen()
                      ? "border-amber-400 bg-amber-400/20 text-amber-200"
                      : "border-white/15 bg-white/5 text-white/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {isFullscreen()
                    ? `↙ ${locale() === "id" ? "Keluar" : "Exit"}`
                    : `⛶ ${locale() === "id" ? "Layar Penuh" : "Fullscreen"}`}
                </button>
              </div>
            </div>

            {/* 3D Board Canvas Container */}
            <div
              class={`relative w-full overflow-hidden rounded-2xl border border-white/15 shadow-2xl ${
                isFullscreen()
                  ? "min-h-0 flex-1"
                  : "aspect-[4/3] min-h-[380px] sm:min-h-[470px]"
              }`}
            >
              <Sudoku3dBoard
                grid={grid()}
                givens={givens()}
                notes={notes()}
                selectedCell={selectedCell()}
                conflicts={conflicts()}
                hintCell={hintCell()}
                theme={theme3d()}
                cameraPreset={cameraPreset()}
                resetCameraTrigger={resetCameraTrigger()}
                interactive={hasConfirmedPlayer() && !isSolved()}
                onSelectCell={(coord) => setSelectedCell(coord)}
              />

              {/* Subtle Gesture Guide Overlay */}
              <div class="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-slate-950/65 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur-sm">
                {locale() === "id"
                  ? "Drag: Putar 360° • Scroll: Zoom • Ketuk kotak lalu tekan 1–9"
                  : "Drag: Orbit 360° • Scroll: Zoom • Tap cell then press 1–9"}
              </div>
            </div>

            {/* In-Fullscreen Compact Controls & Numpad */}
            <Show when={isFullscreen()}>
              <div class="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/10 bg-slate-900/90 p-2.5">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNotesMode((v) => !v)}
                    class={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      notesMode()
                        ? "border-amber-400 bg-amber-400/20 text-amber-200"
                        : "border-white/15 bg-white/5 text-white/75 hover:text-white"
                    }`}
                  >
                    ✏️ {notesMode() ? "ON" : "Notes"}
                  </button>
                  <button
                    type="button"
                    onClick={handleErase}
                    class="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/10"
                  >
                    ⌫ {locale() === "id" ? "Hapus" : "Erase"}
                  </button>
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={undoStack().length === 0 || isSolved()}
                    class="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/10 disabled:opacity-40"
                  >
                    ↩️ Undo
                  </button>
                  <button
                    type="button"
                    onClick={handleSmartHint}
                    disabled={hintsLeft() <= 0 || isSolved()}
                    class="cursor-pointer rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
                  >
                    💡 ({hintsLeft()})
                  </button>
                </div>

                <div class="flex flex-wrap items-center justify-center gap-1">
                  <For each={[1, 2, 3, 4, 5, 6, 7, 8, 9]}>
                    {(digit) => (
                      <button
                        type="button"
                        onClick={() => handleNumberInput(digit)}
                        class="grid h-9 w-9 cursor-pointer place-items-center rounded-lg border border-sky-400/30 bg-sky-500/15 font-mono text-sm font-bold text-white transition hover:bg-sky-500/30"
                      >
                        {digit}
                      </button>
                    )}
                  </For>
                </div>
              </div>
            </Show>

            {/* In-Fullscreen Victory Play-Again Modal */}
            <Show when={isFullscreen() && playAgainOpen()}>
              <div
                role="dialog"
                aria-modal="true"
                class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
              >
                <div class="w-full max-w-md rounded-2xl border border-sky-400/30 bg-slate-900/95 p-6 text-center text-slate-100 shadow-2xl">
                  <div class="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl border border-sky-400/35 bg-sky-400/15 text-3xl shadow-lg">
                    🏆
                  </div>
                  <h3 class="font-display text-xl font-bold text-white">
                    {locale() === "id"
                      ? `Sudoku Selesai, ${playerName()}!`
                      : `Sudoku Solved, ${playerName()}!`}
                  </h3>
                  <p class="mt-1 text-sm text-slate-400">
                    {locale() === "id"
                      ? "Luar biasa! Apakah Anda ingin memainkan puzzle baru?"
                      : "Awesome logic! Would you like to play another puzzle?"}
                  </p>
                  <div class="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                    <div>
                      <div class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        {locale() === "id" ? "Waktu" : "Time"}
                      </div>
                      <div class="mt-0.5 font-mono text-sm font-bold text-sky-300">
                        {formatTime(elapsedSeconds())}
                      </div>
                    </div>
                    <div>
                      <div class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        {locale() === "id" ? "Skor" : "Score"}
                      </div>
                      <div class="mt-0.5 font-mono text-sm font-bold text-amber-300">
                        {score()}
                      </div>
                    </div>
                    <div>
                      <div class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        {locale() === "id" ? "Salah" : "Mistakes"}
                      </div>
                      <div class="mt-0.5 font-mono text-sm font-bold text-slate-200">
                        {mistakes()}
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
                      onClick={() => startNewPuzzle()}
                      class="bg-linear-to-r from-sky-400 to-indigo-400 font-bold text-slate-950 hover:opacity-95"
                    >
                      🔄 {locale() === "id" ? "Main Lagi" : "Play Again"}
                    </Button>
                  </div>
                </div>
              </div>
            </Show>
          </div>

          {/* Right Control Panel (Col 4) */}
          <div class="space-y-5 lg:col-span-4">
            {/* Difficulty Card */}
            <div class="glass rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <h2 class="text-xs font-bold tracking-wider text-slate-400 uppercase">
                {locale() === "id" ? "Tingkat Kesulitan" : "Difficulty Level"}
              </h2>
              <div class="mt-3 grid grid-cols-2 gap-2">
                <For
                  each={[
                    "easy",
                    "medium",
                    "hard",
                    "master",
                  ] as SudokuDifficulty[]}
                >
                  {(level) => (
                    <button
                      type="button"
                      onClick={() => startNewPuzzle(level)}
                      class={`cursor-pointer rounded-xl border px-3 py-2 text-center text-xs font-bold transition ${
                        difficulty() === level
                          ? "border-sky-400 bg-sky-400/20 text-sky-200"
                          : "border-white/10 bg-white/5 text-white/65 hover:text-white"
                      }`}
                    >
                      {difficultyLabel(level)}
                    </button>
                  )}
                </For>
              </div>
            </div>

            {/* Interactive 1-9 Keypad & Actions */}
            <div class="glass rounded-3xl border border-white/10 bg-white/[0.03] p-5">
              <div class="flex items-center justify-between">
                <h2 class="text-xs font-bold tracking-wider text-slate-400 uppercase">
                  {locale() === "id" ? "Kontrol Angka 3D" : "3D Number Pad"}
                </h2>
                <Show when={selectedCell()}>
                  {(sel) => (
                    <span class="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                      R{sel().row + 1} · C{sel().col + 1}
                    </span>
                  )}
                </Show>
              </div>

              {/* Action Toggles */}
              <div class="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNotesMode((v) => !v)}
                  class={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    notesMode()
                      ? "border-amber-400 bg-amber-400/20 text-amber-200"
                      : "border-white/10 bg-white/5 text-white/75 hover:text-white"
                  }`}
                >
                  ✏️{" "}
                  {locale() === "id"
                    ? `Catatan: ${notesMode() ? "ON" : "OFF"}`
                    : `Pencil Notes: ${notesMode() ? "ON" : "OFF"}`}
                </button>
                <button
                  type="button"
                  onClick={handleSmartHint}
                  disabled={hintsLeft() <= 0 || isSolved()}
                  class="cursor-pointer rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-40"
                >
                  💡 Hint ({hintsLeft()})
                </button>
                <button
                  type="button"
                  onClick={handleErase}
                  disabled={isSolved()}
                  class="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10 disabled:opacity-40"
                >
                  ⌫ {locale() === "id" ? "Hapus Kotak" : "Erase Cell"}
                </button>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoStack().length === 0 || isSolved()}
                  class="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10 disabled:opacity-40"
                >
                  ↩️ Undo ({undoStack().length})
                </button>
              </div>

              {/* 1-9 Grid */}
              <div class="mt-4 grid grid-cols-3 gap-2">
                <For each={[1, 2, 3, 4, 5, 6, 7, 8, 9]}>
                  {(digit) => {
                    const left = () => remainingCounts()[digit] ?? 0
                    return (
                      <button
                        type="button"
                        onClick={() => handleNumberInput(digit)}
                        class={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border py-2.5 transition ${
                          left() === 0
                            ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-300/70"
                            : "border-white/15 bg-white/[0.06] text-white hover:border-sky-400/60 hover:bg-sky-500/20"
                        }`}
                      >
                        <span class="font-mono text-xl font-extrabold leading-none">
                          {digit}
                        </span>
                        <span class="mt-1 text-[10px] text-slate-400">
                          {locale() === "id" ? `Sisa ${left()}` : `${left()} left`}
                        </span>
                      </button>
                    )
                  }}
                </For>
              </div>
            </div>

            {/* Keyboard Shortcuts Guide */}
            <div class="glass rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-xs text-slate-300">
              <h3 class="text-xs font-bold tracking-wider text-slate-400 uppercase">
                {locale() === "id" ? "Pintasan Keyboard" : "Keyboard Shortcuts"}
              </h3>
              <ul class="mt-3 space-y-1.5 text-slate-400">
                <li class="flex justify-between">
                  <span>{locale() === "id" ? "Isi Angka" : "Place Digit"}</span>
                  <kbd class="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                    1 – 9
                  </kbd>
                </li>
                <li class="flex justify-between">
                  <span>{locale() === "id" ? "Pindah Kotak" : "Move Cell"}</span>
                  <kbd class="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                    Arrow Keys
                  </kbd>
                </li>
                <li class="flex justify-between">
                  <span>{locale() === "id" ? "Mode Catatan" : "Pencil Notes"}</span>
                  <kbd class="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                    N
                  </kbd>
                </li>
                <li class="flex justify-between">
                  <span>{locale() === "id" ? "Hapus Angka" : "Erase"}</span>
                  <kbd class="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                    Backspace / Del
                  </kbd>
                </li>
                <li class="flex justify-between">
                  <span>Undo</span>
                  <kbd class="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                    Ctrl / Cmd + Z
                  </kbd>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* How to Play Section */}
        <GameHowToPlaySection gameId="sudoku" />

        {/* Comments Section */}
        <div class="mt-10">
          <GameCommentsSection gameSlug="sudoku" />
        </div>
      </main>

      <Footer profile={props.portfolio?.profile} />

      <GameStartDialog
        open={startDialogOpen()}
        onOpenChange={setStartDialogOpen}
        gameId="sudoku"
        gameTitle={
          locale() === "id" ? "Sudoku 3D Challenge" : "3D Sudoku Challenge"
        }
        initialName={playerName()}
        onConfirmStart={(name) => {
          setPlayerName(name)
          setStartDialogOpen(false)
          setHasConfirmedPlayer(true)
        }}
      />

      <GamePlayAgainDialog
        open={playAgainOpen() && !isFullscreen()}
        onOpenChange={(open) => setPlayAgainOpen(open)}
        title={
          locale() === "id"
            ? `Sudoku Selesai, ${playerName()}!`
            : `Sudoku Solved, ${playerName()}!`
        }
        subtitle={
          locale() === "id"
            ? `Level ${difficultyLabel(difficulty())} berhasil ditaklukkan!`
            : `${difficultyLabel(difficulty())} puzzle completed cleanly!`
        }
        stats={[
          {
            label: locale() === "id" ? "Waktu" : "Time",
            value: formatTime(elapsedSeconds()),
          },
          {
            label: locale() === "id" ? "Skor" : "Score",
            value: String(score()),
          },
          {
            label: locale() === "id" ? "Kesalahan" : "Mistakes",
            value: String(mistakes()),
          },
        ]}
        secondaryLabel={locale() === "id" ? "Lihat Papan" : "View Board"}
        onPlayAgain={() => startNewPuzzle()}
      />
    </div>
  )
}

export default GamesSudokuPage
