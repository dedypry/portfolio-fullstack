import { For, Show } from "solid-js"
import type { Language } from "@repo/libs/api"
import type { QuizQuestion } from "../questions.ts"

export interface QuizQuestionCardProps {
  question: QuizQuestion
  locale: Language
  selectedOption: number | null
  isAnswered: boolean
  onSelectOption: (index: number) => void
}

export function QuizQuestionCard(props: QuizQuestionCardProps) {
  return (
    <div class="glass rounded-3xl border-white/10 bg-white/3 p-6 sm:p-8">
      <span class="font-mono text-[11px] font-semibold tracking-wider text-accent-soft uppercase">
        CATEGORY: {props.question.category}
      </span>
      <h2 class="mt-3 font-display text-xl leading-relaxed font-bold text-white sm:text-2xl">
        {props.locale === "id"
          ? props.question.question.id
          : props.question.question.en}
      </h2>

      <div class="mt-6 space-y-3">
        <For
          each={
            props.locale === "id"
              ? props.question.options.id
              : props.question.options.en
          }
        >
          {(opt, idx) => {
            const isSelected = () => props.selectedOption === idx()
            const isCorrect = () => idx() === props.question.answer

            const optionClass = () => {
              if (!props.isAnswered) {
                return "border-white/10 bg-white/[0.03] text-white/85 hover:border-white/25 hover:bg-white/5"
              }
              if (isCorrect()) {
                return "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 ring-2 ring-emerald-400/50"
              }
              if (isSelected()) {
                return "border-rose-500/60 bg-rose-500/20 text-rose-200 ring-2 ring-rose-500/50"
              }
              return "border-white/10 bg-white/[0.03] text-white/85"
            }

            return (
              <button
                type="button"
                onClick={() => props.onSelectOption(idx())}
                disabled={props.isAnswered}
                class={[
                  "group flex w-full items-start gap-4 rounded-2xl border p-4 text-left text-sm transition duration-200",
                  optionClass(),
                ]}
              >
                <span class="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/5 font-mono text-xs font-bold">
                  {String.fromCharCode(65 + idx())}
                </span>
                <span class="flex-1 leading-relaxed">{opt}</span>
              </button>
            )
          }}
        </For>
      </div>

      <Show when={props.isAnswered}>
        <div class="animate-fade-in mt-6 rounded-2xl border border-cyan-400/30 bg-cyan-400/10 p-4">
          <div class="mb-1 text-xs font-bold tracking-wider text-cyan-300 uppercase">
            💡 Penjelasan Teknis:
          </div>
          <p class="text-xs leading-relaxed text-white/80">
            {props.locale === "id"
              ? props.question.explanation.id
              : props.question.explanation.en}
          </p>
        </div>
      </Show>
    </div>
  )
}
