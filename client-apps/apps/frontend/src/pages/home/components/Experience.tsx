import { For, Show } from "solid-js"
import type { ExperienceView } from "@repo/libs"
import { useFrontendI18n } from "../../../i18n/context.tsx"

interface ExperienceProps {
  items: ExperienceView[]
}

export function Experience(props: ExperienceProps) {
  const { dict } = useFrontendI18n()

  return (
    <section id="experience" class="scroll-mt-24 py-20 sm:py-28">
      <div class="container-x">
        <div class="max-w-3xl" data-aos="fade-up">
          <span class="section-eyebrow">{dict().experience.eyebrow}</span>
          <h2 class="section-title text-white">{dict().experience.title}</h2>
          <p class="mt-4 text-base leading-relaxed text-white/70">
            {dict().experience.description}
          </p>
        </div>

        <div class="relative mt-12 space-y-6 before:absolute before:top-2 before:bottom-2 before:left-3 before:hidden before:w-px before:bg-white/10 md:pl-10 md:before:block">
          <For each={props.items}>
            {(item, i) => (
              <article
                data-aos="fade-up"
                data-aos-delay={String(60 + i() * 100)}
                class="glass relative rounded-3xl p-6 transition hover:border-white/20 sm:p-8"
              >
                <span class="absolute top-9 -left-[34px] hidden h-3 w-3 rounded-full border-2 border-ink-950 bg-accent shadow-glow md:block" />

                <div class="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h3 class="font-display text-xl font-bold text-white">
                      {item.role}
                    </h3>
                    <p class="mt-1 text-sm text-accent-soft">
                      {item.company}{" "}
                      <span class="text-white/40">·</span>{" "}
                      <span class="text-white/65">{item.location}</span>
                    </p>
                  </div>

                  <div class="flex flex-wrap items-center gap-2">
                    <span class="chip font-mono">{item.period}</span>
                    <span class="rounded-full border border-cyan-neon/30 bg-cyan-neon/10 px-3 py-1 text-xs font-medium text-cyan-neon">
                      {dict().experience.types[item.type]}
                    </span>
                  </div>
                </div>

                <Show when={item.highlights.length > 0}>
                  <ul class="mt-5 space-y-2 text-sm leading-relaxed text-white/75">
                    <For each={item.highlights}>
                      {(line) => (
                        <li class="flex gap-3">
                          <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-soft" />
                          <span>{line}</span>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>

                <Show when={item.stack.length > 0}>
                  <div class="mt-5 flex flex-wrap gap-1.5">
                    <For each={item.stack}>
                      {(tech) => <span class="chip">{tech}</span>}
                    </For>
                  </div>
                </Show>
              </article>
            )}
          </For>
        </div>
      </div>
    </section>
  )
}
