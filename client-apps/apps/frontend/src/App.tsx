import {
  Loading,
  Match,
  Show,
  Switch,
  createEffect,
  createMemo,
  createSignal,
  lazy,
  onSettled,
} from "solid-js"
import {
  Link,
  RouterProvider,
  matchRoute,
  useRouter,
  type PortfolioResponse,
} from "@repo/libs"
import { Toaster } from "@repo/ui"
import { BackToTopFab } from "./components/BackToTopFab.tsx"
import { CommandPalette } from "./components/CommandPalette.tsx"
import { ScrollProgress } from "./components/ScrollProgress.tsx"
import { ThemeProvider } from "./context/ThemeContext.tsx"
import { FrontendI18nProvider, useFrontendI18n } from "./i18n/context.tsx"
import { fetchPortfolio } from "./lib/api.ts"
import { BlogDetailPage } from "./pages/blogs/detail.tsx"
import { BlogIndexPage } from "./pages/blogs/index.tsx"
import { ContactPage } from "./pages/contact/index.tsx"
import { GamesIndexPage } from "./pages/games/index.tsx"
import { GamesChessPage } from "./pages/games/chess/index.tsx"
import { GamesQuizPage } from "./pages/games/quiz/index.tsx"
import { HomePage } from "./pages/home/index.tsx"
import { PrivacyPolicyPage } from "./pages/policy/index.tsx"
import { TermsOfServicePage } from "./pages/terms/index.tsx"

const GamesChess3dPage = lazy(() => import("./pages/games/chess3d/index.tsx"))
const GamesSudokuPage = lazy(() => import("./pages/games/sodoku/index.tsx"))
const GamesUnoPage = lazy(() => import("./pages/games/uno/index.tsx"))

function FrontendRoutes() {
  const router = useRouter()
  const { locale } = useFrontendI18n()
  const [commandOpen, setCommandOpen] = createSignal(false)
  const [portfolio, setPortfolio] = createSignal<PortfolioResponse | null>(null)
  const [portfolioLoading, setPortfolioLoading] = createSignal(true)
  const [portfolioError, setPortfolioError] = createSignal<string | null>(null)

  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCommandOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  })

  createEffect(
    () => locale(),
    (lang) => {
      setPortfolioLoading(true)
      setPortfolioError(null)
      fetchPortfolio(lang)
        .then((res) => setPortfolio(res))
        .catch((err) => {
          setPortfolioError(
            err instanceof Error ? err.message : "Failed to load portfolio"
          )
        })
        .finally(() => {
          setPortfolioLoading(false)
        })
    }
  )

  const pathname = createMemo(() => router.pathname())

  const isHome = createMemo(() => {
    const p = pathname()
    return p === "/" || p === "/en" || p === "/id"
  })

  const isBlogIndex = createMemo(() => {
    const p = pathname()
    return p === "/blog" || p === "/en/blog" || p === "/id/blog"
  })

  const blogSlug = createMemo(() => {
    const p = pathname()
    return (
      matchRoute("/blog/:slug", p)?.slug ??
      matchRoute("/en/blog/:slug", p)?.slug ??
      matchRoute("/id/blog/:slug", p)?.slug ??
      null
    )
  })

  const isContact = createMemo(() => {
    const p = pathname()
    return p === "/contact" || p === "/en/contact" || p === "/id/contact"
  })

  const isGamesIndex = createMemo(() => {
    const p = pathname()
    return p === "/games" || p === "/en/games" || p === "/id/games"
  })

  const isChessGame = createMemo(() => {
    const p = pathname()
    return (
      p === "/games/chess" ||
      p === "/games/catur" ||
      p === "/en/games/chess" ||
      p === "/id/games/chess"
    )
  })

  const isChess3dGame = createMemo(() => {
    const p = pathname()
    return (
      p === "/games/chess3d" ||
      p === "/games/chess-3d" ||
      p === "/en/games/chess3d" ||
      p === "/id/games/chess3d"
    )
  })

  const isQuizGame = createMemo(() => {
    const p = pathname()
    return (
      p === "/games/quiz" ||
      p === "/en/games/quiz" ||
      p === "/id/games/quiz"
    )
  })

  const isSudokuGame = createMemo(() => {
    const p = pathname()
    return (
      p === "/games/sudoku" ||
      p === "/games/sodoku" ||
      p === "/en/games/sudoku" ||
      p === "/id/games/sudoku" ||
      p === "/en/games/sodoku" ||
      p === "/id/games/sodoku"
    )
  })

  const isUnoGame = createMemo(() => {
    const p = pathname()
    return (
      p === "/games/uno" ||
      p === "/en/games/uno" ||
      p === "/id/games/uno"
    )
  })

  const isPolicy = createMemo(() => {
    const p = pathname()
    return (
      p === "/policy" ||
      p === "/privacy" ||
      p === "/en/policy" ||
      p === "/id/policy" ||
      p === "/en/privacy" ||
      p === "/id/privacy"
    )
  })

  const isTerms = createMemo(() => {
    const p = pathname()
    return (
      p === "/term" ||
      p === "/terms" ||
      p === "/terms-of-service" ||
      p === "/en/term" ||
      p === "/id/term" ||
      p === "/en/terms" ||
      p === "/id/terms" ||
      p === "/en/terms-of-service" ||
      p === "/id/terms-of-service"
    )
  })

  return (
    <>
      <Show when={!isChess3dGame() && !isUnoGame()}>
        <ScrollProgress />
        <BackToTopFab />
      </Show>
      <CommandPalette
        open={commandOpen()}
        onClose={() => setCommandOpen(false)}
        portfolio={portfolio()}
      />

      <Switch
        fallback={
          <main class="container-x flex min-h-screen flex-col items-center justify-center text-center">
            <h1 class="font-display text-5xl font-bold text-white">404</h1>
            <p class="mt-3 text-sm text-white/60">Page not found.</p>
            <Link href="/" class="btn-primary mt-6">
              Back home
            </Link>
          </main>
        }
      >
        <Match when={isHome()}>
          <HomePage
            portfolio={portfolio()}
            loading={portfolioLoading()}
            error={portfolioError()}
            onOpenCommand={() => setCommandOpen(true)}
          />
        </Match>
        <Match when={isBlogIndex()}>
          <BlogIndexPage
            portfolio={portfolio()}
            onOpenCommand={() => setCommandOpen(true)}
          />
        </Match>
        <Match when={blogSlug()}>
          {(slug) => (
            <BlogDetailPage
              slug={slug()}
              portfolio={portfolio()}
              onOpenCommand={() => setCommandOpen(true)}
            />
          )}
        </Match>
        <Match when={isContact()}>
          <ContactPage
            portfolio={portfolio()}
            onOpenCommand={() => setCommandOpen(true)}
          />
        </Match>
        <Match when={isPolicy()}>
          <PrivacyPolicyPage
            portfolio={portfolio()}
            onOpenCommand={() => setCommandOpen(true)}
          />
        </Match>
        <Match when={isTerms()}>
          <TermsOfServicePage
            portfolio={portfolio()}
            onOpenCommand={() => setCommandOpen(true)}
          />
        </Match>
        <Match when={isGamesIndex()}>
          <GamesIndexPage
            portfolio={portfolio()}
            onOpenCommand={() => setCommandOpen(true)}
          />
        </Match>
        <Match when={isChessGame()}>
          <GamesChessPage
            portfolio={portfolio()}
            onOpenCommand={() => setCommandOpen(true)}
          />
        </Match>
        <Match when={isChess3dGame()}>
          <Loading
            fallback={
              <main class="container-x flex min-h-screen items-center justify-center text-sm font-mono text-white/60">
                Loading 3D Chess Arena...
              </main>
            }
          >
            <GamesChess3dPage
              portfolio={portfolio()}
              onOpenCommand={() => setCommandOpen(true)}
            />
          </Loading>
        </Match>
        <Match when={isQuizGame()}>
          <GamesQuizPage
            portfolio={portfolio()}
            onOpenCommand={() => setCommandOpen(true)}
          />
        </Match>
        <Match when={isSudokuGame()}>
          <Loading
            fallback={
              <main class="container-x flex min-h-screen items-center justify-center font-mono text-sm text-white/60">
                Loading 3D Sudoku Challenge...
              </main>
            }
          >
            <GamesSudokuPage
              portfolio={portfolio()}
              onOpenCommand={() => setCommandOpen(true)}
            />
          </Loading>
        </Match>
        <Match when={isUnoGame()}>
          <Loading
            fallback={
              <main class="container-x flex min-h-screen items-center justify-center font-mono text-sm text-white/60">
                Loading UNO Arena...
              </main>
            }
          >
            <GamesUnoPage
              portfolio={portfolio()}
              onOpenCommand={() => setCommandOpen(true)}
            />
          </Loading>
        </Match>
      </Switch>
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <FrontendI18nProvider>
        <Toaster />
        <RouterProvider>
          <FrontendRoutes />
        </RouterProvider>
      </FrontendI18nProvider>
    </ThemeProvider>
  )
}
