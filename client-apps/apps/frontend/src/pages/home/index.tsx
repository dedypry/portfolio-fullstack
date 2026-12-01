import { createEffect } from "solid-js"
import type { PortfolioResponse } from "@repo/libs"
import { MetaSEO } from "../../components/MetaSEO.tsx"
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

import { DEFAULT_FALLBACK_PORTFOLIO } from "../../lib/fallbackPortfolio.ts"

interface HomePageProps {
  portfolio: PortfolioResponse | null
  loading?: boolean
  error?: string | null
  onOpenCommand: () => void
}

export function HomePage(props: HomePageProps) {
  const activePortfolio = () => props.portfolio || DEFAULT_FALLBACK_PORTFOLIO

  createEffect(
    () => activePortfolio(),
    () => {
      refreshAos()
    }
  )

  return (
    <div class="relative min-h-screen">
      <MetaSEO
        title="Dedy Priyatna · Lead E-Commerce Engineer & Full-Stack Architect"
        description="Portofolio resmi Dedy Priyatna (Dedy Pry) — Lead E-Commerce Engineer & Full-Stack Architect. Memimpin tim, merancang arsitektur terdistribusi, dan membangun platform e-commerce performa tinggi."
      />
      <Navigation
        portfolio={activePortfolio()}
        onOpenCommand={props.onOpenCommand}
      />

      <main>
        <Hero profile={activePortfolio().profile} />
        <About profile={activePortfolio().profile} />
        <Experience items={activePortfolio().experiences} />
        <Projects items={activePortfolio().projects} />
        <CaseStudy />
        <Skills
          groups={activePortfolio().skillGroups}
          education={activePortfolio().education}
        />
        <Contact profile={activePortfolio().profile} />
      </main>
      <Footer profile={activePortfolio().profile} />
      <ChatWidget profile={activePortfolio().profile} />
    </div>
  )
}
