import { Show, createEffect } from "solid-js"
import type { PortfolioResponse } from "@repo/libs"
import { About } from "./components/About.tsx"
import { CaseStudy } from "./components/CaseStudy.tsx"
import { ChatWidget } from "./components/chat/ChatWidget.tsx"
import { Contact } from "./components/Contact.tsx"
import { Experience } from "./components/Experience.tsx"
import { Footer } from "../../components/Footer.tsx"
import { Hero } from "./components/Hero.tsx"
import { Navigation } from "../../components/Navigation.tsx"
import { refreshAos } from "../../lib/aos.ts"
import { Projects } from "./components/Projects.tsx"
import { Skills } from "./components/Skills.tsx"

interface HomePageProps {
  portfolio: PortfolioResponse | null
  loading?: boolean
  error?: string | null
  onOpenCommand: () => void
}

export function HomePage(props: HomePageProps) {
  createEffect(
    () => [props.portfolio, props.loading] as const,
    ([portfolio, loading]) => {
      if (portfolio && !loading) {
        refreshAos()
      }
    }
  )

  return (
    <div class="relative min-h-screen">
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <Show
        when={!props.loading || props.portfolio}
        fallback={
          <main class="container-x flex min-h-screen items-center justify-center pt-20">
            <div class="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          </main>
        }
      >
        <Show
          when={props.portfolio}
          fallback={
            <main class="container-x flex min-h-screen items-center justify-center pt-20">
              <div class="glass rounded-3xl p-8 text-center">
                <p class="text-sm text-rose-300">
                  {props.error ?? "Failed to load portfolio"}
                </p>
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
