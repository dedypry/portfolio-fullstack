import { and, count, desc, eq, gte } from "drizzle-orm";
import { db } from "../../db";
import {
  blogs,
  comments,
  educations,
  experiences,
  messages,
  projects,
  skills,
} from "../../db/schema";
import type {
  AdminDashboardStats,
  AdminNotificationItem,
  AdminNotifications,
} from "./model";

const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;

const truncate = (text: string, max: number) =>
  text.length <= max ? text : text.slice(0, max - 1).trimEnd() + "…";

export abstract class DashboardService {
  static async getNotifications(): Promise<AdminNotifications> {
    const recentSince = new Date(Date.now() - RECENT_WINDOW_MS);

    const [
      pendingCommentsRaw,
      unreadMessagesRaw,
      recentApprovedRaw,
      pendingCommentsCountRes,
      unreadMessagesCountRes,
      recentApprovedCountRes,
    ] = await Promise.all([
      db
        .select({
          id: comments.id,
          authorName: comments.authorName,
          body: comments.body,
          createdAt: comments.createdAt,
        })
        .from(comments)
        .where(eq(comments.status, "PENDING"))
        .orderBy(desc(comments.createdAt))
        .limit(5),
      db
        .select({
          id: messages.id,
          name: messages.name,
          subject: messages.subject,
          body: messages.body,
          createdAt: messages.createdAt,
        })
        .from(messages)
        .where(eq(messages.status, "UNREAD"))
        .orderBy(desc(messages.createdAt))
        .limit(5),
      db
        .select({
          id: comments.id,
          authorName: comments.authorName,
          body: comments.body,
          createdAt: comments.createdAt,
        })
        .from(comments)
        .where(
          and(
            eq(comments.status, "APPROVED"),
            eq(comments.isAiReply, false),
            gte(comments.createdAt, recentSince)
          )
        )
        .orderBy(desc(comments.createdAt))
        .limit(5),
      db
        .select({ total: count() })
        .from(comments)
        .where(eq(comments.status, "PENDING")),
      db
        .select({ total: count() })
        .from(messages)
        .where(eq(messages.status, "UNREAD")),
      db
        .select({ total: count() })
        .from(comments)
        .where(
          and(
            eq(comments.status, "APPROVED"),
            eq(comments.isAiReply, false),
            gte(comments.createdAt, recentSince)
          )
        ),
    ]);

    const pendingCommentsCount = Number(pendingCommentsCountRes[0]?.total ?? 0);
    const unreadMessagesCount = Number(unreadMessagesCountRes[0]?.total ?? 0);
    const recentApprovedCount = Number(recentApprovedCountRes[0]?.total ?? 0);

    const actionable: (AdminNotificationItem & { ts: number })[] = [];

    for (const c of pendingCommentsRaw) {
      actionable.push({
        id: `pending-${c.id}`,
        kind: "comment_pending",
        title: `${c.authorName} — needs review`,
        preview: truncate(c.body, 90),
        href: "/comments?status=PENDING",
        createdAt: c.createdAt.toISOString(),
        ts: c.createdAt.getTime(),
      });
    }

    for (const m of unreadMessagesRaw) {
      actionable.push({
        id: `msg-${m.id}`,
        kind: "message_unread",
        title: m.subject?.trim() || `Message from ${m.name}`,
        preview: truncate(`${m.name}: ${m.body}`, 90),
        href: "/messages?status=UNREAD",
        createdAt: m.createdAt.toISOString(),
        ts: m.createdAt.getTime(),
      });
    }

    actionable.sort((a, b) => b.ts - a.ts);

    const recent: AdminNotificationItem[] = recentApprovedRaw.map((c) => ({
      id: `approved-${c.id}`,
      kind: "comment_new",
      title: `${c.authorName} commented`,
      preview: truncate(c.body, 90),
      href: "/comments?status=APPROVED",
      createdAt: c.createdAt.toISOString(),
    }));

    return {
      actionable: actionable.map(({ ts: _ts, ...item }) => item),
      recent,
      counts: {
        pendingComments: pendingCommentsCount,
        unreadMessages: unreadMessagesCount,
        actionableTotal: pendingCommentsCount + unreadMessagesCount,
        recentApprovedComments: recentApprovedCount,
      },
    };
  }

  static async getDashboardStats(): Promise<AdminDashboardStats> {
    const [
      blogTotal,
      blogPublished,
      experienceTotal,
      educationTotal,
      projectTotal,
      skillTotal,
      commentPending,
      commentApproved,
      messageUnread,
      messageTotal,
    ] = await Promise.all([
      db.select({ total: count() }).from(blogs),
      db
        .select({ total: count() })
        .from(blogs)
        .where(eq(blogs.status, "PUBLISHED")),
      db.select({ total: count() }).from(experiences),
      db.select({ total: count() }).from(educations),
      db.select({ total: count() }).from(projects),
      db.select({ total: count() }).from(skills),
      db
        .select({ total: count() })
        .from(comments)
        .where(eq(comments.status, "PENDING")),
      db
        .select({ total: count() })
        .from(comments)
        .where(eq(comments.status, "APPROVED")),
      db
        .select({ total: count() })
        .from(messages)
        .where(eq(messages.status, "UNREAD")),
      db.select({ total: count() }).from(messages),
    ]);

    return {
      blogs: Number(blogTotal[0]?.total ?? 0),
      publishedBlogs: Number(blogPublished[0]?.total ?? 0),
      experiences: Number(experienceTotal[0]?.total ?? 0),
      education: Number(educationTotal[0]?.total ?? 0),
      projects: Number(projectTotal[0]?.total ?? 0),
      skills: Number(skillTotal[0]?.total ?? 0),
      pendingComments: Number(commentPending[0]?.total ?? 0),
      approvedComments: Number(commentApproved[0]?.total ?? 0),
      unreadMessages: Number(messageUnread[0]?.total ?? 0),
      totalMessages: Number(messageTotal[0]?.total ?? 0),
    };
  }

  static async getDashboard() {
    const [stats, notifications] = await Promise.all([
      this.getDashboardStats(),
      this.getNotifications(),
    ]);
    return { stats, notifications };
  }
}
