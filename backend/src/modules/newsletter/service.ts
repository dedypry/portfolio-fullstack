import { and, count, desc, eq, gte } from "drizzle-orm"
import { db } from "../../db"
import { newsletterSubscribers } from "../../db/schema"
import { ServiceError } from "../../utils/errors"
import type { AdminNewsletterSubscriber, NewsletterSubscribeInput } from "./model"

const RATE_WINDOW_MS = 60 * 60 * 1000
const RATE_MAX = 8

function serializeSubscriber(
  row: typeof newsletterSubscribers.$inferSelect
): AdminNewsletterSubscriber {
  return {
    id: row.id,
    email: row.email,
    status: row.status,
    locale: row.locale,
    subscribedAt: row.subscribedAt.toISOString(),
    unsubscribedAt: row.unsubscribedAt
      ? row.unsubscribedAt.toISOString()
      : null,
    createdAt: row.createdAt.toISOString(),
  }
}

export abstract class NewsletterService {
  static async subscribe(args: {
    input: NewsletterSubscribeInput
    sessionId: string
    ipHash: string
    userAgent: string | null
  }) {
    if (args.input.website && args.input.website.trim().length > 0) {
      return {
        ok: true as const,
        message: "You're on the list. Watch your inbox for the next post.",
      }
    }

    const email = args.input.email.toLowerCase()

    const [recentRes] = await db
      .select({ total: count() })
      .from(newsletterSubscribers)
      .where(
        and(
          eq(newsletterSubscribers.sessionId, args.sessionId),
          gte(newsletterSubscribers.createdAt, new Date(Date.now() - RATE_WINDOW_MS))
        )
      )

    if (Number(recentRes?.total ?? 0) >= RATE_MAX) {
      throw new ServiceError(
        429,
        "Too many subscription attempts. Please try again later."
      )
    }

    const existing = await db.query.newsletterSubscribers.findFirst({
      where: eq(newsletterSubscribers.email, email),
    })

    if (existing?.status === "ACTIVE") {
      return {
        ok: true as const,
        message: "You're already subscribed — thanks for staying tuned!",
      }
    }

    const now = new Date()

    if (existing) {
      await db
        .update(newsletterSubscribers)
        .set({
          status: "ACTIVE",
          locale: args.input.locale ?? existing.locale,
          sessionId: args.sessionId,
          ipHash: args.ipHash,
          userAgent: args.userAgent,
          subscribedAt: now,
          unsubscribedAt: null,
        })
        .where(eq(newsletterSubscribers.id, existing.id))
    } else {
      await db.insert(newsletterSubscribers).values({
        email,
        status: "ACTIVE",
        locale: args.input.locale ?? null,
        sessionId: args.sessionId,
        ipHash: args.ipHash,
        userAgent: args.userAgent,
        subscribedAt: now,
      })
    }

    return {
      ok: true as const,
      message: "You're on the list. Watch your inbox for the next post.",
    }
  }

  static async listSubscribers(statusFilter?: string) {
    const validStatus =
      statusFilter === "ACTIVE" || statusFilter === "UNSUBSCRIBED"
        ? statusFilter
        : null

    const rows = await db
      .select()
      .from(newsletterSubscribers)
      .where(
        validStatus ? eq(newsletterSubscribers.status, validStatus) : undefined
      )
      .orderBy(desc(newsletterSubscribers.subscribedAt))

    return rows.map(serializeSubscriber)
  }

  static async deleteSubscriber(id: string) {
    const [deleted] = await db
      .delete(newsletterSubscribers)
      .where(eq(newsletterSubscribers.id, id))
      .returning({ id: newsletterSubscribers.id })
    if (!deleted) throw new ServiceError(404, "Not found")
  }
}