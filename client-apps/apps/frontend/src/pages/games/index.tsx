import { For, Show, createSignal } from "solid-js"
import { useRouter, type PortfolioResponse } from "@repo/libs"
import { Footer } from "../../components/Footer.tsx"
import { Navigation } from "../../components/Navigation.tsx"
import { MetaSEO } from "../../components/MetaSEO.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"
import {
  GameStartDialog,
  getSavedGamePlayerName,
  markPendingGameAutoStart,
  type GameThemeId,
} from "./components/GameStartDialog.tsx"

interface GamesIndexPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

export function GamesIndexPage(props: GamesIndexPageProps) {
  const { locale } = useFrontendI18n()
  const router = useRouter()
  const [pendingGame, setPendingGame] = createSignal<{
    id: GameThemeId
    title: string
    href: string
  } | null>(null)

  const games = [
    {
      id: "chess",
      title: locale() === "id" ? "Game Catur (Chess)" : "Chess Game",
      slug: "chess",
      href: "/games/chess",
      badge: "FEATURED",
      category: locale() === "id" ? "Strategi & AI" : "Strategy & AI",
      description:
        locale() === "id"
          ? "Permainan catur interaktif lengkap dengan mode Tanding vs AI (Stockfish Engine), Pass & Play (2 Pemain LOKAL), dan Online Multiplayer Real-time."
          : "Interactive chess game featuring Singleplayer vs AI (Stockfish), Pass & Play (Local 2P), and Real-time Online Multiplayer.",
      tags: [
        "Singleplayer vs AI",
        "Pass & Play 2P",
        "Online Multiplayer",
        "Chess Clock",
        "Evaluation Bar",
      ],
      icon: "♟️",
      accent: "from-amber-500/20 via-orange-500/10 to-transparent",
    },
    {
      id: "chess3d",
      title: locale() === "id" ? "Game Catur 3D" : "3D Chess Arena",
      slug: "chess3d",
      href: "/games/chess3d",
      badge: "3D WEBGL",
      category: locale() === "id" ? "3D WebGL & Strategi" : "3D WebGL & Strategy",
      description:
        locale() === "id"
          ? "Arena catur 3D interaktif berbasis Babylon.js WebGL dengan kamera orbit 360°, bayangan real-time, 3 tema papan, VS AI, 2P lokal, dan Online Multiplayer."
          : "Interactive 3D chess arena powered by Babylon.js WebGL featuring 360° orbit camera, real-time shadows, 3 board themes, VS AI, Local 2P, and Online Multiplayer.",
      tags: [
        "Babylon.js 3D",
        "360° Orbit Camera",
        "VS AI",
        "Online Multiplayer",
        "3D Themes",
      ],
      icon: "👑",
      accent: "from-violet-500/20 via-indigo-500/10 to-transparent",
      disabled: false,
    },
    {
      id: "sudoku",
      title: "Sudoku 3D Challenge",
      slug: "sudoku",
      href: "/games/sudoku",
      badge: "3D WEBGL",
      category: locale() === "id" ? "Logika & Angka 3D" : "3D Logic & Puzzle",
      description:
        locale() === "id"
          ? "Asah otak dengan papan Sudoku 3D interaktif (Babylon.js) dari Easy hingga Master, mode Pencil Notes, dan hint cerdas."
          : "Challenge your brain on an interactive 3D Babylon.js Sudoku board from Easy to Master with Pencil Notes and smart hints.",
      tags: ["3D Babylon.js", "Logic Puzzle", "Hint Assist"],
      icon: "🧩",
      accent: "from-sky-500/20 via-indigo-500/10 to-transparent",
      disabled: false,
    },
    {
      id: "uno",
      title: locale() === "id" ? "UNO Card Arena" : "UNO Card Arena",
      slug: "uno",
      href: "/games/uno",
      badge: "NEW",
      category: locale() === "id" ? "Kartu & Multiplayer" : "Cards & Multiplayer",
      description:
        locale() === "id"
          ? "Permainan kartu UNO 2–4 pemain mode fullscreen imersif: Solo VS AI Bot (Easy–Hard), Online Multiplayer Real-time, aturan stacking +2/+4, dan Live Chat."
          : "Immersive fullscreen 2–4 player UNO card game featuring Solo VS AI Bots (Easy–Hard), Real-time Online Multiplayer, +2/+4 stacking, and Live Chat.",
      tags: [
        "2–4 Players",
        "VS AI Bot",
        "Online Multiplayer",
        "+2/+4 Stacking",
        "Live Chat",
      ],
      icon: "🃏",
      accent: "from-rose-500/25 via-amber-500/12 to-transparent",
      disabled: false,
    },
    {
      id: "quiz",
      title: "Tech & AI Quiz Arena",
      slug: "quiz",
      href: "/games/quiz",
      badge: "NEW",
      category: locale() === "id" ? "Kuis & Pengetahuan" : "Trivia & Quiz",
      description:
        locale() === "id"
          ? "Kuis pengetahuan teknis interaktif seputar Software Engineering, Arsitektur Web, TypeScript, Bun, dan Artificial Intelligence / MCP Protocol."
          : "Test your knowledge on Software Engineering, Web Architecture, TypeScript, Bun, and Artificial Intelligence / MCP Protocol.",
      tags: ["Web Dev", "Architecture", "AI & MCP", "Online Duel"],
      icon: "⚡",
      accent: "from-cyan-500/20 via-teal-500/10 to-transparent",
      disabled: false,
    },
  ]

  return (
    <div class="relative min-h-screen">
      <MetaSEO
        title={
          locale() === "id"
            ? "Mini Games & Arcade Interaktif"
            : "Mini Games & Interactive Arcade"
        }
        description="Kumpulan game interaktif web: Game Catur Real-Time vs AI & Online Multiplayer, Puzzle Logika, dan Kuis Teknologi oleh Dedy Priyatna."
      />
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <main class="container-x pt-32 pb-24 sm:pt-36">
        <header class="max-w-3xl">
          <span class="text-accent-soft font-mono text-xs tracking-[0.22em] uppercase">
            ARCADE & INTERACTIVE EXPERIENCES
          </span>
          <h1 class="font-display mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            {locale() === "id" ? "Mini Games Interaktif" : "Interactive Mini Games"}
          </h1>
          <p class="mt-4 text-lg text-white/70 leading-relaxed">
            {locale() === "id"
              ? "Koleksi permainan web ringan, catur real-time vs AI, dan tantangan logika interaktif yang dibangun secara native menggunakan teknologi web modern."
              : "A curated collection of lightweight web games, real-time chess vs AI, and interactive logic puzzles built natively with modern web tech."}
          </p>
        </header>

        <section class="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <For each={games}>
            {(game) => (
              <div
                class={[
                  "glass group relative flex flex-col overflow-hidden rounded-3xl p-6 transition duration-300",
                  game.disabled
                    ? "opacity-60 grayscale-40"
                    : "hover:-translate-y-1.5 hover:border-white/20 hover:shadow-2xl",
                ]}
              >
                <div
                  class={`pointer-events-none absolute inset-0 bg-linear-to-br ${game.accent}`}
                />

                <div class="relative flex items-center justify-between gap-2">
                  <span class="text-3xl select-none">{game.icon}</span>
                  <span
                    class={[
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase",
                      game.badge === "FEATURED"
                        ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                        : game.badge === "3D WEBGL"
                          ? "border-violet-400/40 bg-violet-400/15 text-violet-300"
                          : "border-white/10 bg-white/5 text-white/50",
                    ]}
                  >
                    {game.badge}
                  </span>
                </div>

                <div class="relative mt-5 flex-1">
                  <span class="text-accent-soft font-mono text-[11px] font-semibold tracking-wider uppercase">
                    {game.category}
                  </span>
                  <h2 class="font-display mt-1 text-2xl font-bold text-white">
                    {game.title}
                  </h2>
                  <p class="mt-3 text-sm text-white/70 leading-relaxed">
                    {game.description}
                  </p>

                  <div class="mt-4 flex flex-wrap gap-1.5">
                    <For each={game.tags}>
                      {(tag) => (
                        <span class="rounded-full border border-white/10 bg-white/4 px-2.5 py-1 text-[11px] text-white/65">
                          {tag}
                        </span>
                      )}
                    </For>
                  </div>
                </div>

                <div class="relative mt-8 pt-4 border-t border-white/10">
                  <Show
                    when={!game.disabled}
                    fallback={
                      <span class="inline-block text-xs font-medium text-white/40">
                        {locale() === "id" ? "Segera Hadir" : "Coming Soon"}
                      </span>
                    }
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setPendingGame({
                          id: game.id as GameThemeId,
                          title: game.title,
                          href: game.href,
                        })
                      }
                      class="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-accent to-cyan-neon py-3 px-4 text-xs font-bold text-ink-950 shadow-lg transition duration-200 hover:opacity-95"
                    >
                      {locale() === "id" ? "Mainkan Sekarang" : "Play Game Now"} →
                    </button>
                  </Show>
                </div>
              </div>
            )}
          </For>
        </section>
      </main>

      <GameStartDialog
        open={Boolean(pendingGame())}
        onOpenChange={(open) => {
          if (!open) setPendingGame(null)
        }}
        gameId={pendingGame()?.id ?? "chess"}
        gameTitle={pendingGame()?.title ?? ""}
        initialName={getSavedGamePlayerName()}
        onConfirmStart={() => {
          const target = pendingGame()
          if (!target) return
          markPendingGameAutoStart(target.id)
          setPendingGame(null)
          router.navigate(target.href)
        }}
      />

      <Footer profile={props.portfolio?.profile} />
    </div>
  )
}
