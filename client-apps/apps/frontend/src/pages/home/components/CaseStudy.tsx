import { For } from "solid-js"
import { useFrontendI18n } from "../../../i18n/context.tsx"

export function CaseStudy() {
  const { dict } = useFrontendI18n()

  return (
    <section class="section-block scroll-mt-0">
      <div class="container-x">
        <div
          class="glass relative overflow-hidden rounded-3xl p-6 sm:p-10"
          data-aos="zoom-in"
        >
          <div class="bg-cyan-neon/10 pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-3xl" />

          <div class="relative">
            <span class="section-eyebrow">{dict().caseStudy.eyebrow}</span>
            <h2 class="section-title max-w-3xl text-white">
              {dict().caseStudy.title}
            </h2>
            <p class="mt-4 max-w-3xl text-base leading-relaxed text-white/70">
              {dict().caseStudy.description}
            </p>

            <div class="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <For each={dict().caseStudy.metrics}>
                {(metric, i) => (
                  <div
                    data-aos="fade-up"
                    data-aos-delay={String(100 + i() * 80)}
                    class="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <div class="font-display text-cyan-neon text-2xl font-bold">
                      {metric.value}
                    </div>
                    <div class="mt-1 text-xs text-white/60">{metric.label}</div>
                  </div>
                )}
              </For>
            </div>

            <div class="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
              <h3 class="font-display text-lg font-semibold text-white">
                {dict().caseStudy.overviewTitle}
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-white/70">
                {dict().caseStudy.overviewBody}
              </p>
            </div>

            <div class="mt-6 grid gap-6 md:grid-cols-2">
              <div class="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                <h3 class="font-display text-base font-semibold text-white">
                  {dict().caseStudy.challengeTitle}
                </h3>
                <ul class="mt-3 space-y-2 text-sm text-white/70">
                  <For each={dict().caseStudy.challenges}>
                    {(c) => (
                      <li class="flex gap-2.5">
                        <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                        <span>{c}</span>
                      </li>
                    )}
                  </For>
                </ul>
              </div>

              <div class="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                <h3 class="font-display text-base font-semibold text-white">
                  {dict().caseStudy.solutionTitle}
                </h3>
                <ul class="mt-3 space-y-2 text-sm text-white/70">
                  <For each={dict().caseStudy.solutions}>
                    {(s) => (
                      <li class="flex gap-2.5">
                        <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        <span>{s}</span>
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            </div>

            <div class="mt-6 grid gap-6 md:grid-cols-2">
              <div class="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                <h3 class="font-display text-base font-semibold text-white">
                  {dict().caseStudy.architectureTitle}
                </h3>
                <div class="mt-3 space-y-3">
                  <For each={dict().caseStudy.architecture}>
                    {(a) => (
                      <div class="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                        <div class="text-accent-soft text-xs font-semibold">
                          {a.label}
                        </div>
                        <div class="mt-1 text-sm text-white/75">{a.body}</div>
                      </div>
                    )}
                  </For>
                </div>
              </div>

              <div class="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                <h3 class="font-display text-base font-semibold text-white">
                  {dict().caseStudy.impactTitle}
                </h3>
                <ul class="mt-3 space-y-2 text-sm text-white/70">
                  <For each={dict().caseStudy.impact}>
                    {(imp) => (
                      <li class="flex gap-2.5">
                        <span class="bg-cyan-neon mt-2 h-1.5 w-1.5 shrink-0 rounded-full" />
                        <span>{imp}</span>
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
