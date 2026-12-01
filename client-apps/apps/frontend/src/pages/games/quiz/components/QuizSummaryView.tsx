import { For } from "solid-js"
import type { Language } from "@repo/libs/api"
import { QUIZ_QUESTIONS } from "../questions.ts"

export interface QuizUserAnswer {
  questionId: string
  selectedIndex: number
  isCorrect: boolean
  timeSpent: number
}

export interface QuizPerformanceGrade {
  grade: string
  title: string
  color: string
}

export interface QuizSummaryViewProps {
  locale: Language
  score: number
  accuracyPercent: number
  maxStreak: number
  performanceGrade: QuizPerformanceGrade
  userAnswers: QuizUserAnswer[]
  onPlayAgain: () => void
  onBackToLobby: () => void
}

export function QuizSummaryView(props: QuizSummaryViewProps) {
  return (
    <div class="mx-auto max-w-3xl space-y-6">
      <div class="glass rounded-3xl border-white/10 bg-white/3 p-6 text-center sm:p-8">
        <span class="text-xs font-bold tracking-wider text-slate-400 uppercase">
          QUIZ COMPLETED
        </span>

        <div class="mt-4 flex flex-col items-center justify-center">
          <div
            class={[
              "grid h-24 w-24 place-items-center rounded-3xl border-2 font-display text-5xl font-black shadow-2xl",
              props.performanceGrade.color,
            ]}
          >
            {props.performanceGrade.grade}
          </div>
          <h2 class="mt-3 text-xl font-bold text-white">
            {props.performanceGrade.title}
          </h2>
        </div>

        <div class="mt-6 grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div>
            <div class="text-[10px] font-bold text-slate-400 uppercase">
              Total Score
            </div>
            <div class="font-mono text-xl font-black text-cyan-300">
              {props.score}
            </div>
          </div>
          <div>
            <div class="text-[10px] font-bold text-slate-400 uppercase">
              Accuracy
            </div>
            <div class="font-mono text-xl font-black text-emerald-300">
              {props.accuracyPercent}%
            </div>
          </div>
          <div>
            <div class="text-[10px] font-bold text-slate-400 uppercase">
              Max Streak
            </div>
            <div class="font-mono text-xl font-black text-amber-300">
              🔥 {props.maxStreak}x
            </div>
          </div>
        </div>

        <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => props.onPlayAgain()}
            class="rounded-2xl bg-linear-to-r from-accent to-cyan-neon px-6 py-3 text-xs font-bold text-ink-950 shadow-xl transition hover:opacity-95"
          >
            🔄 {props.locale === "id" ? "Main Lagi" : "Play Again"}
          </button>
          <button
            type="button"
            onClick={() => props.onBackToLobby()}
            class="rounded-2xl border border-white/10 bg-white/5 px-6 py-3 text-xs font-bold text-white transition hover:bg-white/10"
          >
            ⚙️{" "}
            {props.locale === "id"
              ? "Ganti Kategori / Mode"
              : "Change Category / Mode"}
          </button>
        </div>
      </div>

      <div class="glass rounded-3xl border-white/10 bg-white/3 p-6 sm:p-8">
        <h3 class="mb-4 font-display text-lg font-bold text-white">
          📋{" "}
          {props.locale === "id"
            ? "Review Jawaban & Penjelasan"
            : "Answer Review & Explanations"}
        </h3>

        <div class="space-y-4">
          <For each={props.userAnswers}>
            {(ans, idx) => {
              const q = QUIZ_QUESTIONS.find(
                (item) => item.id === ans.questionId,
              )
              if (!q) return null

              return (
                <div class="space-y-2 rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                  <div class="flex items-start justify-between gap-2">
                    <span class="font-mono text-xs font-bold text-slate-400">
                      #{idx() + 1}. {q.category.toUpperCase()}
                    </span>
                    <span
                      class={[
                        "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                        ans.isCorrect
                          ? "border border-emerald-400/30 bg-emerald-400/20 text-emerald-300"
                          : "border border-rose-500/30 bg-rose-500/20 text-rose-300",
                      ]}
                    >
                      {ans.isCorrect ? "✓ BENAR" : "✕ SALAH"}
                    </span>
                  </div>

                  <p class="text-sm leading-relaxed font-semibold text-white">
                    {props.locale === "id" ? q.question.id : q.question.en}
                  </p>

                  <div class="space-y-1 pt-1 text-xs text-slate-300">
                    <div>
                      Jawaban Benar:{" "}
                      <span class="font-bold text-emerald-300">
                        {props.locale === "id"
                          ? q.options.id[q.answer]
                          : q.options.en[q.answer]}
                      </span>
                    </div>
                  </div>

                  <div class="mt-2 rounded-xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-[11px] leading-relaxed text-white/80">
                    💡{" "}
                    {props.locale === "id"
                      ? q.explanation.id
                      : q.explanation.en}
                  </div>
                </div>
              )
            }}
          </For>
        </div>
      </div>
    </div>
  )
}
