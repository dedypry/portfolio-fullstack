import { Show, createEffect, createSignal } from "solid-js"
import type { PortfolioResponse } from "@repo/libs"
import { About } from "./components/About.tsx"
import { CaseStudy } from "./components/CaseStudy.tsx"
import { ChatWidget } from "./components/chat/ChatWidget.tsx"
import { Contact } from "./components/Contact.tsx"
import { Experience } from "./components/Experience.tsx"
import { Footer } from "../../components/Footer.tsx"
import { Hero } from "./components/Hero.tsx"
import { Navigation } from "../../components/Navigation.tsx"
import { Projects } from "./components/Projects.tsx"
import { Skills } from "./components/Skills.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"
import { fetchPortfolio } from "../../lib/api.ts"

interface HomePageProps {
  onOpenCommand: () => void
  onPortfolioLoaded?: (data: PortfolioResponse) => void
}

export function HomePage(props: HomePageProps) {
  const { locale } = useFrontendI18n()
  const [data, setData] = createSignal<PortfolioResponse | null>(null)
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<string | null>(null)

  createEffect(
    () => locale(),
    (lang) => {
      let cancelled = false
      setLoading(true)
      setError(null)
      fetchPortfolio(lang)
        .then((res) => {
          if (cancelled) return
          setData(res)
          props.onPortfolioLoaded?.(res)
        })
        .catch((err) => {
          if (cancelled) return
          setError(
            err instanceof Error ? err.message : "Failed to load portfolio"
          )
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
      return () => {
        cancelled = true
      }
    }
  )

  return (
    <div class="relative min-h-screen overflow-x-hidden">
      <Navigation portfolio={data()} onOpenCommand={props.onOpenCommand} />

      <Show
        when={!loading() || data()}
        fallback={
          <main class="container-x flex min-h-screen items-center justify-center pt-20">
            <div class="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          </main>
        }
      >
        <Show
          when={data()}
          fallback={
            <main class="container-x flex min-h-screen items-center justify-center pt-20">
              <div class="glass rounded-3xl p-8 text-center">
                <p class="text-sm text-rose-300">{error()}</p>
              </div>
            </main>
          }
        >
          {(portfolio) => (
            <>
              <main>
                <Hero profile={portfolio().profile} />
                <About profile={portfolio().profile} />
                <Experience items={portfolio().experiences} />
                <Projects items={portfolio().projects} />
                <CaseStudy />
                <Skills
                  groups={portfolio().skillGroups}
                  education={portfolio().education}
                />
                <Contact profile={portfolio().profile} />
              </main>
              <Footer name={portfolio().profile.name} />
              <ChatWidget profile={portfolio().profile} />
            </>
          )}
        </Show>
      </Show>
    </div>
  )
}
