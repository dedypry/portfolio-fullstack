import { For, Show, createSignal, onCleanup, onSettled } from "solid-js"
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
  joinOrCreateFirebaseQuizRoom,
  loadFirebaseGameSession,
  saveFirebaseGameSession,
  subscribeFirebaseQuizRoom,
  updateFirebaseQuizPlayerScore,
} from "../../../lib/firebaseService.ts"
import { QUIZ_QUESTIONS, type QuizQuestion } from "./questions.ts"
import { QuizQuestionCard } from "./components/QuizQuestionCard.tsx"
import { QuizSummaryView } from "./components/QuizSummaryView.tsx"

interface QuizSavedSession {
  gameState: "lobby" | "playing" | "summary"
  mode: QuizMode
  selectedCategory: QuizCategory
  questionsJson: string
  currentIndex: number
  userAnswersJson: string
  score: number
  streak: number
  maxStreak: number
  botScore: number
  roomCode?: string
}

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
  let unsubscribeQuizRoom: (() => void) | null = null
  let isHydratingQuiz = false
  const myPlayerId = getOrCreateFirebasePlayerId()

  const persistQuizSession = (
    overrideState?: "lobby" | "playing" | "summary",
  ) => {
    if (isHydratingQuiz) return
    void saveFirebaseGameSession<QuizSavedSession>("quiz", {
      gameState: overrideState ?? gameState(),
      mode: mode(),
      selectedCategory: selectedCategory(),
      questionsJson: JSON.stringify(questionsList()),
      currentIndex: currentIndex(),
      userAnswersJson: JSON.stringify(userAnswers()),
      score: score(),
      streak: streak(),
      maxStreak: maxStreak(),
      botScore: botScore(),
      roomCode: roomCode(),
    })
  }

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
    if (unsubscribeQuizRoom) unsubscribeQuizRoom()
  })

  const buildQuestionsPool = async (
    category: QuizCategory,
  ): Promise<QuizQuestion[]> => {
    let fetchedQuestions: QuizQuestion[] = []
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || ""
      const catParam = category !== "all" ? category : ""
      const res = await fetch(
        `${apiBase}/api/quiz/questions?category=${catParam}&limit=10`,
      )
      if (res.ok) {
        const json = await res.json()
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          fetchedQuestions = json.data
        }
      }
    } catch {
      // fallback to local question bank
    }

    if (fetchedQuestions.length === 0) {
      let pool = [...QUIZ_QUESTIONS]
      if (category !== "all") {
        pool = pool.filter((q) => q.category === category)
      }
      pool.sort(() => Math.random() - 0.5)
      fetchedQuestions = pool.slice(0, 10)
    }
    return fetchedQuestions
  }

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

    if (saved) {
      setPlayerName(saved)
      setPlayerNameInput(saved)
    }

    void (async () => {
      isHydratingQuiz = true
      const session = await loadFirebaseGameSession<QuizSavedSession>("quiz")
      isHydratingQuiz = false

      if (roomParam) {
        setMode("multiplayer")
        setInputRoom(roomParam)
        if (saved) {
          await joinQuizRoom(
            roomParam,
            session?.roomCode === roomParam.toLowerCase() ? session : null,
          )
        } else {
          setStartDialogOpen(true)
        }
        return
      }

      if (
        session &&
        (session.gameState === "playing" || session.gameState === "summary") &&
        session.questionsJson
      ) {
        try {
          const parsedQuestions = JSON.parse(
            session.questionsJson,
          ) as QuizQuestion[]
          const parsedAnswers = session.userAnswersJson
            ? (JSON.parse(session.userAnswersJson) as {
                questionId: string
                selectedIndex: number
                isCorrect: boolean
                timeSpent: number
              }[])
            : []

          if (parsedQuestions.length > 0) {
            setMode(session.mode ?? "speedrun")
            setSelectedCategory(session.selectedCategory ?? "all")
            setQuestionsList(parsedQuestions)
            setCurrentIndex(
              Math.min(session.currentIndex ?? 0, parsedQuestions.length - 1),
            )
            setUserAnswers(parsedAnswers)
            setScore(session.score ?? 0)
            setStreak(session.streak ?? 0)
            setMaxStreak(session.maxStreak ?? 0)
            setBotScore(session.botScore ?? 0)
            setGameState(session.gameState)

            if (session.mode === "multiplayer" && session.roomCode) {
              setRoomCode(session.roomCode)
              setInputRoom(session.roomCode)
              setIsOnlineConnected(true)
              subscribeToOpponentScore(session.roomCode)
            }

            if (session.gameState === "playing") {
              startTimer()
              if (session.mode === "vs_bot") {
                simulateBotAnswer()
              }
            }
            return
          }
        } catch {
          // ignore malformed stored quiz session
        }
      }

      if (autoStart && saved) {
        void startQuiz()
      }
    })()
  })

  const handleRequestStartQuiz = () => {
    const activeName =
      mode() === "multiplayer" ? playerNameInput().trim() : playerName().trim()
    if (!activeName) {
      setStartDialogOpen(true)
      return
    }
    if (mode() === "multiplayer") {
      void joinQuizRoom(inputRoom())
    } else {
      void startQuiz()
    }
  }

  // Start Quiz Session
  const startQuiz = async (prebuiltQuestions?: QuizQuestion[]) => {
    const fetchedQuestions =
      prebuiltQuestions && prebuiltQuestions.length > 0
        ? prebuiltQuestions
        : await buildQuestionsPool(selectedCategory())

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

    if (mode() === "multiplayer" && roomCode()) {
      void updateFirebaseQuizPlayerScore(
        roomCode(),
        myPlayerId,
        playerNameInput() || playerName() || "Player",
        0,
        0,
      )
    }

    persistQuizSession("playing")
    startTimer()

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

    // Sync score to Firebase Realtime Database in Online Duel mode
    if (mode() === "multiplayer" && roomCode()) {
      void updateFirebaseQuizPlayerScore(
        roomCode(),
        myPlayerId,
        playerNameInput() || playerName() || "Player",
        score(),
        currentIndex() + 1,
      )
    }
    persistQuizSession()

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
      persistQuizSession("playing")
      startTimer()

      if (mode() === "vs_bot") {
        simulateBotAnswer()
      }
    } else {
      // Quiz Finished!
      setGameState("summary")
      persistQuizSession("summary")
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

  const subscribeToOpponentScore = (cleanCode: string) => {
    if (unsubscribeQuizRoom) unsubscribeQuizRoom()
    unsubscribeQuizRoom = subscribeFirebaseQuizRoom(cleanCode, (roomData) => {
      if (!roomData.players) return
      const opponents = Object.values(roomData.players).filter(
        (p) => p.id !== myPlayerId,
      )
      if (opponents.length > 0) {
        const highestOpponent = Math.max(...opponents.map((o) => o.score ?? 0))
        setOnlineOpponentScore(highestOpponent)
      }
    })
  }

  // Connect Online Duel via Firebase Realtime Database
  const joinQuizRoom = async (
    codeToJoin: string,
    restoredSession?: QuizSavedSession | null,
  ) => {
    if (!codeToJoin.trim()) return
    const cleanCode = codeToJoin.trim().toLowerCase()
    setRoomCode(cleanCode)

    try {
      const urlObj = new URL(window.location.href)
      urlObj.searchParams.set("room", cleanCode)
      window.history.pushState({}, "", urlObj.toString())
    } catch {
      // fallback
    }

    const defaultPool = await buildQuestionsPool(selectedCategory())
    const activeName = playerNameInput().trim() || playerName().trim() || "Player"

    const room = await joinOrCreateFirebaseQuizRoom(
      cleanCode,
      myPlayerId,
      activeName,
      selectedCategory(),
      JSON.stringify(defaultPool),
    )

    setIsOnlineConnected(true)
    subscribeToOpponentScore(cleanCode)

    let roomQuestions = defaultPool
    if (room.questionsJson) {
      try {
        const parsed = JSON.parse(room.questionsJson) as QuizQuestion[]
        if (parsed.length > 0) roomQuestions = parsed
      } catch {
        // fallback
      }
    }

    if (
      restoredSession &&
      (restoredSession.gameState === "playing" ||
        restoredSession.gameState === "summary")
    ) {
      setQuestionsList(roomQuestions)
      setCurrentIndex(
        Math.min(restoredSession.currentIndex ?? 0, roomQuestions.length - 1),
      )
      if (restoredSession.userAnswersJson) {
        try {
          setUserAnswers(JSON.parse(restoredSession.userAnswersJson))
        } catch {
          // ignore
        }
      }
      setScore(restoredSession.score ?? 0)
      setStreak(restoredSession.streak ?? 0)
      setMaxStreak(restoredSession.maxStreak ?? 0)
      setGameState(restoredSession.gameState)
      if (restoredSession.gameState === "playing") {
        startTimer()
      }
      return
    }

    await startQuiz(roomQuestions)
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
                  <span class="text-[10px] text-white/50 mt-1">Realtime Multiplayer</span>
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

                <button
                  type="button"
                  onClick={() => {
                    const code = generateOnlineRoomCode()
                    setInputRoom(code)
                    void joinQuizRoom(code)
                  }}
                  class="w-full cursor-pointer rounded-xl bg-linear-to-r from-cyan-400 via-teal-400 to-emerald-400 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:opacity-95"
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
                      void joinQuizRoom(inputRoom())
                    }
                  }}
                  class="flex items-center gap-2"
                >
                  <input
                    type="text"
                    maxlength={16}
                    placeholder={
                      locale() === "id"
                        ? "Kode room (misal: QUIZ9)"
                        : "Room code (e.g. QUIZ9)"
                    }
                    value={inputRoom()}
                    onInput={(e) =>
                      setInputRoom(e.currentTarget.value.toUpperCase())
                    }
                    class="flex-1 rounded-xl border border-white/10 bg-white/4 px-3 py-2 font-mono text-xs font-bold tracking-wider text-white uppercase focus:border-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!inputRoom().trim()}
                    class="cursor-pointer rounded-xl bg-accent px-4 py-2 text-xs font-bold text-ink-950 transition hover:opacity-95 disabled:opacity-40"
                  >
                    {locale() === "id" ? "Gabung" : "Join"}
                  </button>
                </form>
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
            <QuizQuestionCard
              question={currentQuestion()!}
              locale={locale()}
              selectedOption={selectedOption()}
              isAnswered={isAnswered()}
              onSelectOption={selectOption}
            />
          </div>
        </Show>

        {/* SUMMARY / RESULTS STATE */}
        <Show when={gameState() === "summary"}>
          <QuizSummaryView
            locale={locale()}
            score={score()}
            accuracyPercent={accuracyPercent()}
            maxStreak={maxStreak()}
            performanceGrade={performanceGrade()}
            userAnswers={userAnswers()}
            onPlayAgain={() => void startQuiz()}
            onBackToLobby={() => {
              setGameState("lobby")
              persistQuizSession("lobby")
            }}
          />
        </Show>

        <GameHowToPlaySection gameId="quiz" />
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
            void joinQuizRoom(inputRoom())
          } else {
            void startQuiz()
          }
        }}
      />

      <Footer profile={props.portfolio?.profile} />
    </div>
  )
}
