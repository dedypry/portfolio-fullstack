import { For, Show } from "solid-js"
import { Link, type PortfolioResponse } from "@repo/libs"
import { Footer } from "../../components/Footer.tsx"
import { Navigation } from "../../components/Navigation.tsx"
import { MetaSEO } from "../../components/MetaSEO.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"

interface GamesIndexPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

export function GamesIndexPage(props: GamesIndexPageProps) {
  const { locale } = useFrontendI18n()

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
          ? "Permainan catur interaktif lengkap dengan mode Tanding vs AI (Stockfish Engine), Pass & Play (2 Pemain LOKAL), dan Online Multiplayer Real-time menggunakan Elysia WebSocket."
          : "Interactive chess game featuring Singleplayer vs AI (Stockfish), Pass & Play (Local 2P), and Real-time Online Multiplayer powered by Elysia WebSocket.",
      tags: [
        "Singleplayer vs AI",
        "Pass & Play 2P",
        "Online WebSocket",
        "Chess Clock",
        "Evaluation Bar",
      ],
      icon: "♟️",
      accent: "from-amber-500/20 via-orange-500/10 to-transparent",
    },
    {
      id: "sudoku",
      title: "Sudoku Challenge",
      slug: "sudoku",
      href: "#",
      badge: "COMING SOON",
      category: locale() === "id" ? "Logika & Angka" : "Logic & Puzzle",
      description:
        locale() === "id"
          ? "Asah otak dengan teka-teki Sudoku berbagai tingkat kesulitan dari Easy hingga Master dengan hint cerdas."
          : "Challenge your brain with Sudoku puzzles ranging from Easy to Master with intelligent hint system.",
      tags: ["Logic Puzzle", "Daily Challenge", "Hint Assist"],
      icon: "🧩",
      accent: "from-cyan-500/20 via-blue-500/10 to-transparent",
      disabled: true,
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
                    ? "opacity-60 grayscale-[40%]"
                    : "hover:-translate-y-1.5 hover:border-white/20 hover:shadow-2xl",
                ]}
              >
                <div
                  class={`pointer-events-none absolute inset-0 bg-gradient-to-br ${game.accent}`}
                />

                <div class="relative flex items-center justify-between gap-2">
                  <span class="text-3xl select-none">{game.icon}</span>
                  <span
                    class={[
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase",
                      game.badge === "FEATURED"
                        ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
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
                        <span class="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-white/65">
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
                    <Link
                      href={game.href}
                      class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-accent to-cyan-neon py-3 px-4 text-xs font-bold text-ink-950 shadow-lg transition duration-200 hover:opacity-95"
                    >
                      {locale() === "id" ? "Mainkan Sekarang" : "Play Game Now"} →
                    </Link>
                  </Show>
                </div>
              </div>
            )}
          </For>
        </section>
      </main>

      <Footer profile={props.portfolio?.profile} />
    </div>
  )
}
