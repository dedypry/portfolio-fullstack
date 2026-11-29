import { For, Show, onSettled } from "solid-js"
import type { EducationView, SkillGroupView } from "@repo/libs"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import { initSpotlightContainer } from "../../../lib/spotlight.ts"

interface SkillsProps {
  groups: SkillGroupView[]
  education: EducationView[]
}

export function Skills(props: SkillsProps) {
  const { dict } = useFrontendI18n()
  let sectionRef!: HTMLElement

  onSettled(() => initSpotlightContainer(sectionRef))

  return (
    <section
      ref={sectionRef}
      id="skills"
      class="section-block"
    >
      <div class="container-x">
        <div class="max-w-3xl" data-aos="fade-up">
          <span class="section-eyebrow">{dict().skills.eyebrow}</span>
          <h2 class="section-title text-white">{dict().skills.title}</h2>
          <p class="text-body-muted mt-4 text-base leading-relaxed">
            {dict().skills.description}
          </p>
        </div>

        <div class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <For each={props.groups}>
            {(group, i) => (
              <div
                data-aos="fade-up"
                data-aos-delay={String(50 + i() * 70)}
                class="spotlight-card glass rounded-3xl p-6 transition duration-300 hover:-translate-y-1"
              >
                <h3 class="font-display text-base font-semibold text-white">
                  {group.title}
                </h3>
                <div class="mt-4 flex flex-wrap gap-2">
                  <For each={group.skills}>
                    {(skill) => <span class="chip">{skill}</span>}
                  </For>
                </div>
              </div>
            )}
          </For>
        </div>

        <Show when={props.education.length > 0}>
          <div class="mt-6" data-aos="fade-up" data-aos-delay="120">
            <span class="section-eyebrow">{dict().skills.educationEyebrow}</span>
            <div class="mt-3 grid gap-6 md:grid-cols-2">
              <For each={props.education}>
                {(edu, i) => (
                  <div
                    data-aos="fade-up"
                    data-aos-delay={String(150 + i() * 90)}
                    class="spotlight-card glass rounded-3xl p-6 transition duration-300 hover:-translate-y-1"
                  >
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <h3 class="font-display text-lg font-bold text-white">
                        {edu.degree}
                      </h3>
                      <span class="chip font-mono">{edu.period}</span>
                    </div>
                    <p class="mt-1.5 text-sm text-accent-soft">
                      {edu.school}{" "}
                      <span class="text-white/40">·</span>{" "}
                      <span class="text-white/65">{edu.location}</span>
                    </p>
                    <Show when={edu.description}>
                      {(desc) => (
                        <p class="mt-3 text-sm text-white/70">{desc()}</p>
                      )}
                    </Show>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>
      </div>
    </section>
  )
}
