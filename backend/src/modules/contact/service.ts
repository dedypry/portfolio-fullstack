import { and, count, desc, eq, gte } from "drizzle-orm";
import { db } from "../../db";
import { messages } from "../../db/schema";
import { ServiceError } from "../../utils/errors";
import type { ContactSubmitInput } from "./model";

const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_MAX = 5;

export abstract class ContactService {
  static async submitMessage(args: {
    input: ContactSubmitInput;
    sessionId: string;
    ipHash: string;
    userAgent: string | null;
  }) {
    if (args.input.website && args.input.website.trim().length > 0) {
      return { ok: true };
    }

    const [recentRes] = await db
      .select({ total: count() })
      .from(messages)
      .where(
        and(
          eq(messages.sessionId, args.sessionId),
          gte(messages.createdAt, new Date(Date.now() - RATE_WINDOW_MS))
        )
      );

    if (Number(recentRes?.total ?? 0) >= RATE_MAX) {
      throw new ServiceError(
        429,
        "You've sent a lot of messages recently. Please try again in a bit."
      );
    }

    await db.insert(messages).values({
      name: args.input.name,
      email: args.input.email.toLowerCase(),
      subject: args.input.subject ?? null,
      body: args.input.body,
      status: "UNREAD",
      sessionId: args.sessionId,
      ipHash: args.ipHash,
      userAgent: args.userAgent,
    });

    return { ok: true };
  }

  static listMessages(statusFilter?: string) {
    const validStatus =
      statusFilter === "UNREAD" ||
      statusFilter === "READ" ||
      statusFilter === "ARCHIVED"
        ? statusFilter
        : null;

    return db
      .select()
      .from(messages)
      .where(validStatus ? eq(messages.status, validStatus) : undefined)
      .orderBy(desc(messages.createdAt));
  }

  static async markAllRead() {
    await db
      .update(messages)
      .set({ status: "READ", readAt: new Date() })
      .where(eq(messages.status, "UNREAD"));
  }

  static async updateStatus(
    id: string,
    status: "UNREAD" | "READ" | "ARCHIVED"
  ) {
    const [updated] = await db
      .update(messages)
      .set({
        status,
        readAt:
          status === "READ"
            ? new Date()
            : status === "UNREAD"
              ? null
              : undefined,
      })
      .where(eq(messages.id, id))
      .returning();

    if (!updated) throw new ServiceError(404, "Not found");
    return updated;
  }

  static async deleteMessage(id: string) {
    const [deleted] = await db
      .delete(messages)
      .where(eq(messages.id, id))
      .returning({ id: messages.id });
    if (!deleted) throw new ServiceError(404, "Not found");
  }
}
