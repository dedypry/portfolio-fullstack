import { For, onSettled } from "solid-js"
import type { ProfileView } from "@repo/libs"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import { initSpotlightContainer } from "../../../lib/spotlight.ts"

interface AboutProps {
  profile: ProfileView
}

export function About(props: AboutProps) {
  const { dict } = useFrontendI18n()
  let sectionRef!: HTMLElement

  onSettled(() => initSpotlightContainer(sectionRef))

  return (
    <section
      ref={sectionRef}
      id="about"
      class="section-block"
    >
      <div class="container-x">
        <div class="max-w-3xl" data-aos="fade-up">
          <span class="section-eyebrow">{dict().about.eyebrow}</span>
          <h2 class="section-title text-white">{dict().about.title}</h2>
          <p class="text-body mt-4 text-base leading-relaxed sm:text-lg">
            {props.profile.description || dict().about.description}
          </p>
        </div>

        <div class="mt-6 grid gap-5 md:grid-cols-3">
          <For each={dict().about.items}>
            {(item, i) => (
              <div
                data-aos="fade-up"
                data-aos-delay={String(80 + i() * 80)}
                class="spotlight-card glass rounded-3xl p-6 transition duration-300 hover:-translate-y-1"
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
