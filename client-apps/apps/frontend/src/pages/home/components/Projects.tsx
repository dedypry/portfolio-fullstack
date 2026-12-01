import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
} from "solid-js"
import { refreshAos } from "../../../lib/aos.ts"
import { resolveAssetUrl, type ProjectView } from "@repo/libs"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import { ArrowUpRightIcon } from "../../../components/Icons.tsx"
import { initSpotlightContainer } from "../../../lib/spotlight.ts"

interface ProjectsProps {
  items: ProjectView[]
}

const ACCENT_BG: Record<string, string> = {
  violet: "from-violet-500/20 via-indigo-500/5 to-transparent",
  cyan: "from-cyan-400/20 via-sky-500/5 to-transparent",
  emerald: "from-emerald-400/20 via-teal-500/5 to-transparent",
  amber: "from-amber-400/20 via-orange-500/5 to-transparent",
  rose: "from-rose-400/20 via-pink-500/5 to-transparent",
}

const CATEGORIES = ["all", "Web", "Mobile", "Backend", "Landing", "Games"] as const

export function Projects(props: ProjectsProps) {
  const { dict } = useFrontendI18n()
  const [filter, setFilter] = createSignal<(typeof CATEGORIES)[number]>("all")
  let sectionRef!: HTMLElement

  const filtered = createMemo(() => {
    const f = filter()
    if (f === "all") return props.items
    return props.items.filter((item) => item.category === f)
  })

  createEffect(
    () => [filter(), filtered().length] as const,
    () => {
      refreshAos()
    }
  )

  onSettled(() => initSpotlightContainer(sectionRef))

  return (
    <section ref={sectionRef} id="projects" class="section-block">
      <div class="container-x">
        <div
          class="flex flex-wrap items-end justify-between gap-6"
          data-aos="fade-up"
        >
          <div class="max-w-2xl">
            <span class="section-eyebrow">{dict().projects.eyebrow}</span>
            <h2 class="section-title text-white">{dict().projects.title}</h2>
            <p class="mt-4 text-base leading-relaxed text-white/70">
              {dict().projects.description}
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <For each={CATEGORIES}>
              {(cat) => (
                <button
                  type="button"
                  onClick={() => setFilter(cat)}
                  class={[
                    "rounded-full border px-4 py-1.5 text-xs font-medium transition",
                    filter() === cat
                      ? "shadow-glow border-accent bg-accent text-white"
                      : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white",
                  ]}
                >
                  {dict().projects.filters[cat]}
                </button>
              )}
            </For>
          </div>
        </div>

        <div class="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <For each={filtered()}>
            {(item, i) => (
              <article
                data-aos="fade-up"
                data-aos-delay={String(40 + (i() % 6) * 70)}
                class="spotlight-card glass group relative flex flex-col overflow-hidden rounded-3xl transition duration-300 hover:-translate-y-1"
              >
                <div
                  class={[
                    "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60 transition group-hover:opacity-90",
                    ACCENT_BG[item.accent ?? "violet"] ?? ACCENT_BG.violet,
                  ]}
                />

                <Show when={item.coverImage}>
                  {(img) => (
                    <div class="relative aspect-[16/9] w-full overflow-hidden border-b border-white/10">
                      <img
                        src={resolveAssetUrl(img())}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                </Show>

                <div class="relative flex flex-1 flex-col p-6">
                  <div class="flex items-center justify-between gap-2">
                    <span class="chip font-mono text-[11px]">
                      {item.category}
                    </span>
                    <Show when={item.featured}>
                      <span class="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        {dict().projects.featured}
                      </span>
                    </Show>
                  </div>

                  <h3 class="font-display mt-4 text-xl font-bold text-white">
                    {item.name}
                  </h3>
                  <p class="text-accent-soft mt-1 text-xs font-medium">
                    {item.tagline}
                  </p>
                  <p class="text-body-muted mt-3 flex-1 text-sm leading-relaxed">
                    {item.description}
                  </p>

                  <Show when={item.impact?.trim()}>
                    <div class="border-cyan-neon/20 bg-cyan-neon/5 mt-4 rounded-2xl border px-3.5 py-2.5">
                      <div class="text-cyan-neon font-mono text-[10px] font-semibold tracking-wider uppercase">
                        {dict().projects.impactLabel}
                      </div>
                      <p class="text-body mt-1 text-xs leading-relaxed">
                        {item.impact}
                      </p>
                    </div>
                  </Show>

                  <Show when={item.stack.length > 0}>
                    <div class="mt-5 flex flex-wrap gap-1.5">
                      <For each={item.stack}>
                        {(tech) => (
                          <span class="chip border-accent/20 bg-accent/10 font-mono text-[11px]">
                            {tech}
                          </span>
                        )}
                      </For>
                    </div>
                  </Show>

                  <Show when={item.link}>
                    {(href) => (
                      <a
                        href={href()}
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-cyan-neon mt-5 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                      >
                        {dict().projects.visitProject}
                        <ArrowUpRightIcon size={14} />
                      </a>
                    )}
                  </Show>
                </div>
              </article>
            )}
          </For>
        </div>
      </div>
    </section>
  )
}
