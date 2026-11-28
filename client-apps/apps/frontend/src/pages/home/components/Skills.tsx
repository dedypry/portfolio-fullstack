import { For, Show } from "solid-js"
import type { EducationView, SkillGroupView } from "@repo/libs"
import { useFrontendI18n } from "../../../i18n/context.tsx"

interface SkillsProps {
  groups: SkillGroupView[]
  education: EducationView[]
}

export function Skills(props: SkillsProps) {
  const { dict } = useFrontendI18n()

  return (
    <section id="skills" class="scroll-mt-24 py-20 sm:py-28">
      <div class="container-x">
        <div class="max-w-3xl" data-aos="fade-up">
          <span class="section-eyebrow">{dict().skills.eyebrow}</span>
          <h2 class="section-title text-white">{dict().skills.title}</h2>
          <p class="mt-4 text-base leading-relaxed text-white/70">
            {dict().skills.description}
          </p>
        </div>

        <div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <For each={props.groups}>
            {(group, i) => (
              <div
                data-aos="fade-up"
                data-aos-delay={String(50 + i() * 70)}
                class="glass rounded-3xl p-6"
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
          <div class="mt-12" data-aos="fade-up" data-aos-delay="120">
            <span class="section-eyebrow">{dict().skills.educationEyebrow}</span>
            <div class="mt-3 grid gap-6 md:grid-cols-2">
              <For each={props.education}>
                {(edu, i) => (
                  <div
                    data-aos="fade-up"
                    data-aos-delay={String(150 + i() * 90)}
                    class="glass rounded-3xl p-6"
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
