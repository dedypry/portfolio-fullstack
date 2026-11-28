import { For } from "solid-js"
import type { ProfileView } from "@repo/libs"
import { useFrontendI18n } from "../../../i18n/context.tsx"

interface AboutProps {
  profile: ProfileView
}

export function About(props: AboutProps) {
  const { dict } = useFrontendI18n()

  return (
    <section id="about" class="scroll-mt-24 py-20 sm:py-28">
      <div class="container-x">
        <div class="max-w-3xl" data-aos="fade-up">
          <span class="section-eyebrow">{dict().about.eyebrow}</span>
          <h2 class="section-title text-white">{dict().about.title}</h2>
          <p class="mt-4 text-base leading-relaxed text-white/70 sm:text-lg">
            {props.profile.description || dict().about.description}
          </p>
        </div>

        <div class="mt-12 grid gap-6 md:grid-cols-3">
          <For each={dict().about.items}>
            {(item, i) => (
              <div
                data-aos="fade-up"
                data-aos-delay={String(80 + i() * 80)}
                class="glass rounded-3xl p-6 transition hover:-translate-y-1 hover:border-white/20"
              >
                <div class="font-mono text-xs font-semibold text-accent-soft">
                  0{i() + 1}
                </div>
                <h3 class="mt-3 font-display text-lg font-semibold text-white">
                  {item.title}
                </h3>
                <p class="mt-2 text-sm leading-relaxed text-white/65">
                  {item.body}
                </p>
              </div>
            )}
          </For>
        </div>
      </div>
    </section>
  )
}
