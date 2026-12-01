import { For, Show, createSignal, onCleanup, onSettled } from "solid-js"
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
import { QUIZ_QUESTIONS, type QuizQuestion } from "./questions.ts"

interface GamesQuizPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

type QuizMode = "speedrun" | "vs_bot" | "multiplayer"
type QuizCategory = "all" | "web" | "backend" | "ai" | "devops"

// Web Audio Sound FX Generator for Quiz
function playQuizSound(type: "correct" | "wrong" | "combo" | "finish") {
  if (typeof window === "undefined") return
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.connect(gain)
    gain.connect(ctx.destination)

    const now = ctx.currentTime

    if (type === "correct") {
      osc.type = "sine"
      osc.frequency.setValueAtTime(523.25, now) // C5
      osc.frequency.setValueAtTime(659.25, now + 0.08) // E5
      gain.gain.setValueAtTime(0.15, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.25)
      osc.start(now)
      osc.stop(now + 0.25)
    } else if (type === "wrong") {
      osc.type = "sawtooth"
      osc.frequency.setValueAtTime(220, now)
      osc.frequency.setValueAtTime(160, now + 0.1)
      gain.gain.setValueAtTime(0.2, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.3)
      osc.start(now)
      osc.stop(now + 0.3)
    } else if (type === "combo") {
      osc.type = "triangle"
      osc.frequency.setValueAtTime(523.25, now)
      osc.frequency.setValueAtTime(659.25, now + 0.06)
      osc.frequency.setValueAtTime(783.99, now + 0.12) // G5
      gain.gain.setValueAtTime(0.2, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.3)
      osc.start(now)
      osc.stop(now + 0.3)
    } else if (type === "finish") {
      osc.type = "sine"
      osc.frequency.setValueAtTime(440, now)
      osc.frequency.linearRampToValueAtTime(880, now + 0.35)
      gain.gain.setValueAtTime(0.25, now)
      gain.gain.linearRampToValueAtTime(0.01, now + 0.35)
      osc.start(now)
      osc.stop(now + 0.35)
    }
  } catch {
    // Audio Context restricted
  }
}

export function GamesQuizPage(props: GamesQuizPageProps) {
  const { locale } = useFrontendI18n()

  // Navigation / Game State
  const [gameState, setGameState] = createSignal<"lobby" | "playing" | "summary">("lobby")
  const [mode, setMode] = createSignal<QuizMode>("speedrun")
  const [selectedCategory, setSelectedCategory] = createSignal<QuizCategory>("all")

  // Quiz Playing State
  const [questionsList, setQuestionsList] = createSignal<QuizQuestion[]>([])
  const [currentIndex, setCurrentIndex] = createSignal(0)
  const [userAnswers, setUserAnswers] = createSignal<
    { questionId: string; selectedIndex: number; isCorrect: boolean; timeSpent: number }[]
  >([])
  const [score, setScore] = createSignal(0)
  const [streak, setStreak] = createSignal(0)
  const [maxStreak, setMaxStreak] = createSignal(0)
  const [selectedOption, setSelectedOption] = createSignal<number | null>(null)
  const [isAnswered, setIsAnswered] = createSignal(false)
  const [playAgainOpen, setPlayAgainOpen] = createSignal(false)

  // AI Bot Score Tracking
  const [botScore, setBotScore] = createSignal(0)
  const [botAnswer, setBotAnswer] = createSignal<number | null>(null)

  // Online Multiplayer WS
  const [roomCode, setRoomCode] = createSignal("")
  const [inputRoom, setInputRoom] = createSignal("")
  const [playerName, setPlayerName] = createSignal(getSavedGamePlayerName())
  const [startDialogOpen, setStartDialogOpen] = createSignal(false)
  const [playerNameInput, setPlayerNameInput] = createSignal(
    getSavedGamePlayerName()
  )
  const [isOnlineConnected, setIsOnlineConnected] = createSignal(false)
  const [onlineOpponentScore, setOnlineOpponentScore] = createSignal(0)
  let wsClient: WebSocket | null = null

  // Timer State (15 seconds per question)
  const [timeLeft, setTimeLeft] = createSignal(15)
  let timerInterval: ReturnType<typeof setInterval> | null = null

  const currentQuestion = () => questionsList()[currentIndex()]

  const startTimer = () => {
    if (timerInterval) clearInterval(timerInterval)
    setTimeLeft(15)

    timerInterval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          handleTimeout()
          return 0
        }
        return t - 1
      })
    }, 1000)
  }

  const handleTimeout = () => {
    if (isAnswered()) return
    selectOption(-1) // Timeout (wrong answer)
  }

  onCleanup(() => {
    if (timerInterval) clearInterval(timerInterval)
    if (wsClient) wsClient.close()
  })

  onSettled(() => {
    const autoStart = consumePendingGameAutoStart("quiz")
    const saved = getSavedGamePlayerName()
    let roomParam: string | null = null
    try {
      const params = new URLSearchParams(window.location.search)
      roomParam = params.get("room")
    } catch {
      // fallback
    }

    if (roomParam) {
      setMode("multiplayer")
      setInputRoom(roomParam)
      if (saved) {
        setPlayerName(saved)
        setPlayerNameInput(saved)
        joinQuizRoom(roomParam)
      } else {
        setStartDialogOpen(true)
      }
      return
    }

    if (autoStart && saved) {
      setPlayerName(saved)
      setPlayerNameInput(saved)
      void startQuiz()
    }
  })

  const handleRequestStartQuiz = () => {
    const activeName =
      mode() === "multiplayer" ? playerNameInput().trim() : playerName().trim()
    if (!activeName) {
      setStartDialogOpen(true)
      return
    }
    if (mode() === "multiplayer") {
      joinQuizRoom(inputRoom())
    } else {
      void startQuiz()
    }
  }

  // Start Kuis Session from Database API
  const startQuiz = async () => {
    let fetchedQuestions: QuizQuestion[] = []
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || ""
      const catParam = selectedCategory() !== "all" ? selectedCategory() : ""
      const res = await fetch(`${apiBase}/api/quiz/questions?category=${catParam}&limit=10`)
      if (res.ok) {
        const json = await res.json()
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          fetchedQuestions = json.data
        }
      }
    } catch {
      // fallback
    }

    if (fetchedQuestions.length === 0) {
      let pool = [...QUIZ_QUESTIONS]
      if (selectedCategory() !== "all") {
        pool = pool.filter((q) => q.category === selectedCategory())
      }
      pool.sort(() => Math.random() - 0.5)
      fetchedQuestions = pool.slice(0, 10)
    }

    setQuestionsList(fetchedQuestions)
    setCurrentIndex(0)
    setUserAnswers([])
    setScore(0)
    setStreak(0)
    setMaxStreak(0)
    setBotScore(0)
    setBotAnswer(null)
    setSelectedOption(null)
    setIsAnswered(false)
    setPlayAgainOpen(false)
    setGameState("playing")

    startTimer()

    // Trigger bot thinking if vs_bot mode
    if (mode() === "vs_bot") {
      simulateBotAnswer()
    }
  }

  // Simulate AI Bot Answer
  const simulateBotAnswer = () => {
    setBotAnswer(null)
    const q = currentQuestion()
    if (!q) return

    const botDelay = Math.floor(Math.random() * 2000) + 2000 // 2-4 seconds
    setTimeout(() => {
      if (gameState() !== "playing") return
      // 80% accuracy for bot
      const willBeCorrect = Math.random() < 0.8
      const botChoice = willBeCorrect ? q.answer : (q.answer + 1) % 4
      setBotAnswer(botChoice)
      if (botChoice === q.answer) {
        setBotScore((s) => s + 100)
      }
    }, botDelay)
  }

  // Select Option Callback
  const selectOption = (idx: number) => {
    if (isAnswered()) return
    setIsAnswered(true)
    if (timerInterval) clearInterval(timerInterval)

    setSelectedOption(idx)
    const q = currentQuestion()
    if (!q) return

    const isCorrect = idx === q.answer
    const timeSpent = 15 - timeLeft()

    if (isCorrect) {
      const newStreak = streak() + 1
      setStreak(newStreak)
      if (newStreak > maxStreak()) setMaxStreak(newStreak)

      // Calculate score with Speed & Streak multiplier
      const speedBonus = timeLeft() * 10
      const streakMultiplier = newStreak >= 3 ? 2 : 1
      const points = (100 + speedBonus) * streakMultiplier
      setScore((s) => s + points)

      if (newStreak >= 3) playQuizSound("combo")
      else playQuizSound("correct")
    } else {
      setStreak(0)
      playQuizSound("wrong")
    }

    setUserAnswers((prev) => [
      ...prev,
      {
        questionId: q.id,
        selectedIndex: idx,
        isCorrect,
        timeSpent,
      },
    ])

    // Broadcast answer to WebSocket if online mode
    if (mode() === "multiplayer" && wsClient && wsClient.readyState === WebSocket.OPEN) {
      wsClient.send(
        JSON.stringify({
          type: "quiz_answer",
          score: score(),
          questionIndex: currentIndex(),
        })
      )
    }

    // Auto advance to next question after 1.8s
    setTimeout(() => {
      nextQuestion()
    }, 1800)
  }

  // Advance to Next Question
  const nextQuestion = () => {
    if (currentIndex() + 1 < questionsList().length) {
      setCurrentIndex((i) => i + 1)
      setSelectedOption(null)
      setIsAnswered(false)
      startTimer()

      if (mode() === "vs_bot") {
        simulateBotAnswer()
      }
    } else {
      // Quiz Finished!
      setGameState("summary")
      playQuizSound("finish")

      const didWin =
        mode() === "vs_bot"
          ? score() >= botScore()
          : mode() === "multiplayer"
            ? score() >= onlineOpponentScore()
            : accuracyPercent() >= 60

      if (didWin) {
        setPlayAgainOpen(true)
      }
    }
  }

  // Connect Online WebSocket
  const joinQuizRoom = (codeToJoin: string) => {
    if (!codeToJoin.trim()) return
    const cleanCode = codeToJoin.trim().toLowerCase()
    setRoomCode(cleanCode)

    // Update query param ?room=cleanCode in browser URL without full reload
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
    const url = `${protocol}//${wsHost}/ws/quiz?room=${encodeURIComponent(cleanCode)}&name=${name}`
    wsClient = new WebSocket(url)

    wsClient.onopen = () => {
      setIsOnlineConnected(true)
      startQuiz()
    }

    wsClient.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.type === "quiz_answer" && typeof data.score === "number") {
          setOnlineOpponentScore(data.score)
        }
      } catch {
        // ignore
      }
    }

    wsClient.onclose = () => {
      setIsOnlineConnected(false)
    }
  }

  // Grade Performance Evaluation
  const accuracyPercent = () => {
    if (userAnswers().length === 0) return 0
    const correctCount = userAnswers().filter((a) => a.isCorrect).length
    return Math.round((correctCount / userAnswers().length) * 100)
  }

  const performanceGrade = () => {
    const acc = accuracyPercent()
    if (acc >= 90) return { grade: "S", title: "Master Architect 🏆", color: "text-amber-300 border-amber-400/40 bg-amber-400/10" }
    if (acc >= 75) return { grade: "A", title: "Senior Engineer 🚀", color: "text-emerald-300 border-emerald-400/40 bg-emerald-400/10" }
    if (acc >= 60) return { grade: "B", title: "Mid-Level Developer 💻", color: "text-cyan-300 border-cyan-400/40 bg-cyan-400/10" }
    return { grade: "C", title: "Junior Apprentice 📚", color: "text-rose-300 border-rose-400/40 bg-rose-400/10" }
  }

  return (
    <div class="relative min-h-screen bg-slate-950 text-slate-100">
      <MetaSEO
        title={locale() === "id" ? "Tech & AI Quiz Arena" : "Tech & AI Quiz Arena"}
        description="Uji pengetahuan Software Engineering, Microservices, TypeScript, Bun, dan Agentic AI / MCP Protocol di Tech & AI Quiz Arena."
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
          <span class="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-300">
            ⚡ TECH QUIZ ARENA
          </span>
        </div>

        {/* LOBBY STATE */}
        <Show when={gameState() === "lobby"}>
          <div class="mx-auto max-w-3xl glass rounded-3xl p-6 sm:p-8 border-white/10 bg-white/3">
            <div class="text-center">
              <span class="text-4xl">⚡</span>
              <h1 class="font-display mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Tech & AI Quiz Arena
              </h1>
              <p class="mt-3 text-sm leading-relaxed text-white/70 max-w-xl mx-auto">
                {locale() === "id"
                  ? "Uji pemahaman teknis Anda seputar arsitektur web modern, microservices terdistribusi, Bun runtime, TypeScript, dan Agentic AI / MCP Protocol."
                  : "Test your technical mastery in modern web architecture, distributed microservices, Bun runtime, TypeScript, and Agentic AI / MCP Protocol."}
              </p>
            </div>

            {/* Mode Selection */}
            <div class="mt-8">
              <label class="text-xs font-bold tracking-wider text-slate-400 uppercase block mb-3">
                {locale() === "id" ? "Pilih Mode Kuis:" : "Select Quiz Mode:"}
              </label>
              <div class="grid gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setMode("speedrun")}
                  class={[
                    "flex flex-col items-center justify-center p-4 rounded-2xl border text-center transition",
                    mode() === "speedrun"
                      ? "border-amber-400 bg-amber-400/15 text-white ring-1 ring-amber-400/40"
                      : "border-white/10 bg-white/5 text-white/65 hover:text-white hover:border-white/20",
                  ]}
                >
                  <span class="text-2xl mb-1">⏱️</span>
                  <span class="text-xs font-bold">Solo Speedrun</span>
                  <span class="text-[10px] text-white/50 mt-1">10 Soal · 15s Timer</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("vs_bot")}
                  class={[
                    "flex flex-col items-center justify-center p-4 rounded-2xl border text-center transition",
                    mode() === "vs_bot"
                      ? "border-amber-400 bg-amber-400/15 text-white ring-1 ring-amber-400/40"
                      : "border-white/10 bg-white/5 text-white/65 hover:text-white hover:border-white/20",
                  ]}
                >
                  <span class="text-2xl mb-1">🤖</span>
                  <span class="text-xs font-bold">VS AI Bot</span>
                  <span class="text-[10px] text-white/50 mt-1">Adu Skor Lawan AI</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("multiplayer")}
                  class={[
                    "flex flex-col items-center justify-center p-4 rounded-2xl border text-center transition",
                    mode() === "multiplayer"
                      ? "border-amber-400 bg-amber-400/15 text-white ring-1 ring-amber-400/40"
                      : "border-white/10 bg-white/5 text-white/65 hover:text-white hover:border-white/20",
                  ]}
                >
                  <span class="text-2xl mb-1">🌐</span>
                  <span class="text-xs font-bold">Online Duel</span>
                  <span class="text-[10px] text-white/50 mt-1">WebSocket Multiplayer</span>
                </button>
              </div>
            </div>

            {/* Category Filter */}
            <div class="mt-6">
              <label class="text-xs font-bold tracking-wider text-slate-400 uppercase block mb-3">
                {locale() === "id" ? "Pilih Kategori Topik:" : "Select Topic Category:"}
              </label>
              <div class="flex flex-wrap gap-2">
                <For
                  each={[
                    { id: "all", label: locale() === "id" ? "Semua Topik" : "All Topics" },
                    { id: "web", label: "Web Architecture" },
                    { id: "backend", label: "Distributed Backend" },
                    { id: "ai", label: "AI & MCP Protocol" },
                    { id: "devops", label: "DevOps & Security" },
                  ]}
                >
                  {(cat) => (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(cat.id as QuizCategory)}
                      class={[
                        "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                        selectedCategory() === cat.id
                          ? "border-cyan-400 bg-cyan-400/20 text-cyan-300"
                          : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                      ]}
                    >
                      {cat.label}
                    </button>
                  )}
                </For>
              </div>
            </div>

            {/* Online Room Section */}
            <Show when={mode() === "multiplayer"}>
              <div class="mt-6 pt-5 border-t border-white/10 space-y-3">
                <div class="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label class="text-[11px] font-medium text-slate-400 block mb-1">
                      {locale() === "id" ? "Nama Anda:" : "Your Name:"}
                    </label>
                    <input
                      type="text"
                      value={playerNameInput()}
                      onInput={(e) => setPlayerNameInput(e.currentTarget.value)}
                      class="w-full rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label class="text-[11px] font-medium text-slate-400 block mb-1">
                      {locale() === "id" ? "Kode Room Duel:" : "Duel Room Code:"}
                    </label>
                    <input
                      type="text"
                      placeholder="misal: quiz123"
                      value={inputRoom()}
                      onInput={(e) => setInputRoom(e.currentTarget.value)}
                      class="w-full rounded-xl border border-white/10 bg-white/4 px-3 py-2 text-xs text-white focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </Show>

            {/* Start CTA Button */}
            <div class="mt-8 flex justify-end">
              <button
                type="button"
                onClick={handleRequestStartQuiz}
                class="rounded-2xl bg-linear-to-r from-accent to-cyan-neon px-8 py-3.5 text-xs font-bold text-ink-950 shadow-xl transition hover:opacity-95 cursor-pointer"
              >
                🚀{" "}
                {mode() === "multiplayer"
                  ? locale() === "id"
                    ? "Masuk Room & Mulai Duel"
                    : "Join Room & Start Duel"
                  : locale() === "id"
                    ? "Mulai Kuis Sekarang"
                    : "Start Quiz Now"}
              </button>
            </div>
          </div>
        </Show>

        {/* PLAYING STATE */}
        <Show when={gameState() === "playing" && currentQuestion()}>
          <div class="mx-auto max-w-3xl space-y-6">
            {/* Top Scoreboard & Timer Bar */}
            <div class="glass rounded-2xl p-4 border-white/10 bg-white/3 flex items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <span class="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-bold text-amber-300">
                  {currentIndex() + 1} / {questionsList().length}
                </span>
                <Show when={playerName()}>
                  <span class="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80">
                    👤 {playerName()}
                  </span>
                </Show>
                <Show when={streak() >= 2}>
                  <span class="rounded-full bg-linear-to-r from-rose-500 to-amber-500 px-3 py-1 text-xs font-extrabold text-white animate-bounce shadow-glow">
                    🔥 {streak()}x Streak!
                  </span>
                </Show>
              </div>

              {/* Timer Progress */}
              <div class="flex items-center gap-2">
                <span class="font-mono text-xs font-bold text-slate-300">
                  ⏱️ {timeLeft()}s
                </span>
                <Show when={mode() === "multiplayer" && isOnlineConnected()}>
                  <div class="flex items-center gap-2">
                    <span class="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      🟢 Room: {roomCode()}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const link = `${window.location.origin}/games/quiz?room=${roomCode()}`
                        navigator.clipboard.writeText(link)
                        alert(locale() === "id" ? "Link room kuis disalin! Bagikan ke lawan." : "Quiz room link copied! Share with opponent.")
                      }}
                      class="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 font-semibold text-emerald-300 text-[10px] hover:bg-emerald-500/30 transition"
                    >
                      🔗 {locale() === "id" ? "Salin Link" : "Copy Link"}
                    </button>
                  </div>
                </Show>
                <Show when={mode() === "vs_bot"}>
                  <span class="rounded-full bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-0.5 text-[10px] font-bold text-indigo-300">
                    🤖 Bot {botAnswer() !== null ? `Chose #${botAnswer()! + 1}` : "Thinking..."}
                  </span>
                </Show>
              </div>

              <div class="flex items-center gap-4">
                <div class="text-right">
                  <div class="text-[10px] text-slate-400 uppercase font-bold">Score</div>
                  <div class="font-mono text-sm font-extrabold text-cyan-300">{score()}</div>
                </div>

                <Show when={mode() === "vs_bot"}>
                  <div class="text-right border-l border-white/10 pl-3">
                    <div class="text-[10px] text-slate-400 uppercase font-bold">Bot AI</div>
                    <div class="font-mono text-sm font-extrabold text-rose-400">{botScore()}</div>
                  </div>
                </Show>

                <Show when={mode() === "multiplayer"}>
                  <div class="text-right border-l border-white/10 pl-3">
                    <div class="text-[10px] text-slate-400 uppercase font-bold">Lawan</div>
                    <div class="font-mono text-sm font-extrabold text-emerald-400">{onlineOpponentScore()}</div>
                  </div>
                </Show>
              </div>
            </div>

            {/* Countdown Timer Bar */}
            <div class="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                class="h-full bg-linear-to-r from-cyan-400 to-amber-400 transition-all duration-1000 ease-linear"
                style={{ width: `${(timeLeft() / 15) * 100}%` }}
              />
            </div>

            {/* Question Card */}
            <div class="glass rounded-3xl p-6 sm:p-8 border-white/10 bg-white/3">
              <span class="text-accent-soft font-mono text-[11px] font-semibold tracking-wider uppercase">
                CATEGORY: {currentQuestion().category}
              </span>
              <h2 class="font-display mt-3 text-xl font-bold leading-relaxed text-white sm:text-2xl">
                {locale() === "id" ? currentQuestion().question.id : currentQuestion().question.en}
              </h2>

              {/* Options Grid */}
              <div class="mt-6 space-y-3">
                <For
                  each={
                    locale() === "id"
                      ? currentQuestion().options.id
                      : currentQuestion().options.en
                  }
                >
                  {(opt, idx) => {
                    const isSelected = () => selectedOption() === idx()
                    const isCorrect = () => idx() === currentQuestion().answer

                    let btnClass = "border-white/10 bg-white/[0.03] text-white/85 hover:border-white/25 hover:bg-white/5"
                    if (isAnswered()) {
                      if (isCorrect()) {
                        btnClass = "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 ring-2 ring-emerald-400/50"
                      } else if (isSelected()) {
                        btnClass = "border-rose-500/60 bg-rose-500/20 text-rose-200 ring-2 ring-rose-500/50"
                      }
                    }

                    return (
                      <button
                        type="button"
                        onClick={() => selectOption(idx())}
                        disabled={isAnswered()}
                        class={[
                          "group flex w-full items-start gap-4 rounded-2xl border p-4 text-left text-sm transition duration-200",
                          btnClass,
                        ]}
                      >
                        <span class="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/5 font-mono text-xs font-bold">
                          {String.fromCharCode(65 + idx())}
                        </span>
                        <span class="flex-1 leading-relaxed">{opt}</span>
                      </button>
                    )
                  }}
                </For>
              </div>

              {/* Explanation Reveal upon Answer */}
              <Show when={isAnswered()}>
                <div class="mt-6 rounded-2xl border border-cyan-400/30 bg-cyan-400/10 p-4 animate-fade-in">
                  <div class="text-xs font-bold text-cyan-300 uppercase tracking-wider mb-1">
                    💡 Penjelasan Teknis:
                  </div>
                  <p class="text-xs text-white/80 leading-relaxed">
                    {locale() === "id"
                      ? currentQuestion().explanation.id
                      : currentQuestion().explanation.en}
                  </p>
                </div>
              </Show>
            </div>
          </div>
        </Show>

        {/* SUMMARY / RESULTS STATE */}
        <Show when={gameState() === "summary"}>
          <div class="mx-auto max-w-3xl space-y-6">
            <div class="glass rounded-3xl p-6 sm:p-8 text-center border-white/10 bg-white/3">
              <span class="text-xs font-bold tracking-wider text-slate-400 uppercase">
                QUIZ COMPLETED
              </span>

              {/* Grade Badge */}
              <div class="mt-4 flex flex-col items-center justify-center">
                <div
                  class={[
                    "grid h-24 w-24 place-items-center rounded-3xl border-2 font-display text-5xl font-black shadow-2xl",
                    performanceGrade().color,
                  ]}
                >
                  {performanceGrade().grade}
                </div>
                <h2 class="mt-3 text-xl font-bold text-white">
                  {performanceGrade().title}
                </h2>
              </div>

              {/* Stats Bar */}
              <div class="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <div>
                  <div class="text-[10px] text-slate-400 uppercase font-bold">Total Score</div>
                  <div class="font-mono text-xl font-black text-cyan-300">{score()}</div>
                </div>
                <div>
                  <div class="text-[10px] text-slate-400 uppercase font-bold">Accuracy</div>
                  <div class="font-mono text-xl font-black text-emerald-300">{accuracyPercent()}%</div>
                </div>
                <div>
                  <div class="text-[10px] text-slate-400 uppercase font-bold">Max Streak</div>
                  <div class="font-mono text-xl font-black text-amber-300">🔥 {maxStreak()}x</div>
                </div>
              </div>

              {/* Action Controls */}
              <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startQuiz}
                  class="rounded-2xl bg-linear-to-r from-accent to-cyan-neon px-6 py-3 text-xs font-bold text-ink-950 shadow-xl transition hover:opacity-95"
                >
                  🔄 {locale() === "id" ? "Main Lagi" : "Play Again"}
                </button>
                <button
                  type="button"
                  onClick={() => setGameState("lobby")}
                  class="rounded-2xl border border-white/10 bg-white/5 px-6 py-3 text-xs font-bold text-white transition hover:bg-white/10"
                >
                  ⚙️ {locale() === "id" ? "Ganti Kategori / Mode" : "Change Category / Mode"}
                </button>
              </div>
            </div>

            {/* Detailed Question Review List */}
            <div class="glass rounded-3xl p-6 sm:p-8 border-white/10 bg-white/3">
              <h3 class="font-display text-lg font-bold text-white mb-4">
                📋 {locale() === "id" ? "Review Jawaban & Penjelasan" : "Answer Review & Explanations"}
              </h3>

              <div class="space-y-4">
                <For each={userAnswers()}>
                  {(ans, idx) => {
                    const q = QUIZ_QUESTIONS.find((item) => item.id === ans.questionId)
                    if (!q) return null

                    return (
                      <div class="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-2">
                        <div class="flex items-start justify-between gap-2">
                          <span class="font-mono text-xs font-bold text-slate-400">
                            #{idx() + 1}. {q.category.toUpperCase()}
                          </span>
                          <span
                            class={[
                              "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                              ans.isCorrect
                                ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/30"
                                : "bg-rose-500/20 text-rose-300 border border-rose-500/30",
                            ]}
                          >
                            {ans.isCorrect ? "✓ BENAR" : "✕ SALAH"}
                          </span>
                        </div>

                        <p class="text-sm font-semibold text-white leading-relaxed">
                          {locale() === "id" ? q.question.id : q.question.en}
                        </p>

                        <div class="text-xs text-slate-300 pt-1 space-y-1">
                          <div>
                            Jawaban Benar:{" "}
                            <span class="font-bold text-emerald-300">
                              {locale() === "id" ? q.options.id[q.answer] : q.options.en[q.answer]}
                            </span>
                          </div>
                        </div>

                        <div class="mt-2 rounded-xl bg-cyan-400/10 border border-cyan-400/20 p-3 text-[11px] text-white/80 leading-relaxed">
                          💡 {locale() === "id" ? q.explanation.id : q.explanation.en}
                        </div>
                      </div>
                    )
                  }}
                </For>
              </div>
            </div>
          </div>
        </Show>

        <GameCommentsSection gameSlug="quiz" />
      </main>

      <GamePlayAgainDialog
        open={playAgainOpen()}
        onOpenChange={setPlayAgainOpen}
        title={
          locale() === "id"
            ? "Selamat, Anda Menang! 🏆"
            : "Congratulations, You Won! 🏆"
        }
        subtitle={performanceGrade().title}
        stats={[
          { label: "Grade", value: performanceGrade().grade },
          { label: "Score", value: String(score()) },
          { label: "Accuracy", value: `${accuracyPercent()}%` },
        ]}
        secondaryLabel={locale() === "id" ? "Lihat Review" : "View Review"}
        onPlayAgain={() => {
          setPlayAgainOpen(false)
          void startQuiz()
        }}
      />

      <GameStartDialog
        open={startDialogOpen()}
        onOpenChange={setStartDialogOpen}
        gameId="quiz"
        gameTitle="Tech & AI Quiz Arena"
        initialName={playerName()}
        onConfirmStart={(name) => {
          setPlayerName(name)
          setPlayerNameInput(name)
          setStartDialogOpen(false)
          if (mode() === "multiplayer" && inputRoom().trim()) {
            joinQuizRoom(inputRoom())
          } else {
            void startQuiz()
          }
        }}
      />

      <Footer profile={props.portfolio?.profile} />
    </div>
  )
}
