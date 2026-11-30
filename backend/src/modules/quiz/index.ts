import { Elysia, t } from "elysia"
import { db } from "../../db"
import { quizQuestions } from "../../db/schema"
import { desc, eq, sql } from "drizzle-orm"

export const quizModule = new Elysia({ prefix: "/api/quiz" }).get(
  "/questions",
  async ({ query }) => {
    const categoryFilter = query.category?.trim().toLowerCase()
    const limitNum = Math.min(Math.max(Number(query.limit) || 10, 1), 50)

    let rows
    if (categoryFilter && categoryFilter !== "all") {
      rows = await db
        .select()
        .from(quizQuestions)
        .where(eq(quizQuestions.category, categoryFilter))
        .orderBy(sql`RANDOM()`)
        .limit(limitNum)
    } else {
      rows = await db
        .select()
        .from(quizQuestions)
        .orderBy(sql`RANDOM()`)
        .limit(limitNum)
    }

    const formatted = rows.map((r) => ({
      id: r.id,
      category: r.category,
      question: {
        id: r.questionId,
        en: r.questionEn,
      },
      options: {
        id: (r.optionsId as string[]) || [],
        en: (r.optionsEn as string[]) || [],
      },
      answer: r.answerIndex,
      explanation: {
        id: r.explanationId,
        en: r.explanationEn,
      },
    }))

    return {
      success: true,
      count: formatted.length,
      data: formatted,
    }
  },
  {
    query: t.Object({
      category: t.Optional(t.String()),
      limit: t.Optional(t.String()),
    }),
  }
)
