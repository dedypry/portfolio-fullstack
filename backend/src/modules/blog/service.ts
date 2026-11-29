import { and, asc, count, desc, eq, gte, lte, ne, sql } from "drizzle-orm";
import { db } from "../../db";
import { blogs, comments, users, type BlogTx } from "../../db/schema";
import { ServiceError } from "../../utils/errors";
import {
  blogChannel,
  getPusherServer,
  PUSHER_EVENTS,
} from "../../utils/pusher";
import { pickT, type Language } from "../../utils/translations";
import { AiService } from "../ai/service";
import type {
  BlogDetail,
  BlogInput,
  BlogListItem,
  CommentNode,
  CommentSubmitInput,
} from "./model";

const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_MAX = 5;

function computeReadingMinutes(html: string): number {
  const plain = html.replace(/<[^>]+>/g, " ").trim();
  const words = plain ? plain.split(/\s+/).length : 0;
  return Math.max(1, Math.round(words / 200));
}

function buildCommentTree(
  rows: {
    id: string;
    parentId: string | null;
    authorName: string;
    authorWebsite: string | null;
    body: string;
    createdAt: Date;
    isAiReply: boolean;
  }[]
): CommentNode[] {
  const byId = new Map<string, CommentNode>();
  const roots: CommentNode[] = [];

  for (const row of rows) {
    byId.set(row.id, {
      id: row.id,
      parentId: row.parentId,
      authorName: row.authorName,
      authorWebsite: row.authorWebsite,
      body: row.body,
      createdAt: row.createdAt.toISOString(),
      isAiReply: row.isAiReply,
      replies: [],
    });
  }

  for (const row of rows) {
    const node = byId.get(row.id)!;
    if (row.parentId && byId.has(row.parentId)) {
      byId.get(row.parentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function publicCommentPayload(c: {
  id: string;
  parentId: string | null;
  authorName: string;
  authorWebsite: string | null;
  body: string;
  createdAt: Date;
  isAiReply: boolean;
}) {
  return {
    id: c.id,
    parentId: c.parentId,
    authorName: c.authorName,
    authorWebsite: c.authorWebsite,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    isAiReply: c.isAiReply,
  };
}

export abstract class BlogService {
  /* ─── Public Queries & Engagement ───────────────────────── */

  static async getPublishedBlogs(lang: Language): Promise<BlogListItem[]> {
    try {
      const now = new Date();
      const rows = await db
        .select()
        .from(blogs)
        .where(and(eq(blogs.status, "PUBLISHED"), lte(blogs.publishedAt, now)))
        .orderBy(desc(blogs.publishedAt));

      if (rows.length === 0) return [];

      const approvedCounts = await db
        .select({
          blogId: comments.blogId,
          total: count(),
        })
        .from(comments)
        .where(eq(comments.status, "APPROVED"))
        .groupBy(comments.blogId);

      const countMap = new Map(
        approvedCounts.map((r) => [r.blogId, Number(r.total)])
      );

      return rows.map((b) => {
        const tx = pickT<BlogTx>(b.translations, lang, {
          title: "",
          excerpt: "",
          content: "",
        });
        return {
          id: b.id,
          slug: b.slug,
          publishedAt: b.publishedAt ? b.publishedAt.toISOString() : null,
          readingTime: b.readingTime,
          coverImage: b.coverImage,
          tags: b.tags,
          title: tx.title,
          excerpt: tx.excerpt,
          viewCount: b.viewCount,
          favoriteCount: b.favoriteCount,
          shareCount: b.shareCount,
          commentCount: countMap.get(b.id) ?? 0,
        };
      });
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[blog.getPublishedBlogs] DB query failed:", err);
      }
      return [];
    }
  }

  static async getBlogBySlug(
    slug: string,
    lang: Language
  ): Promise<BlogDetail | null> {
    const rows = await db
      .select({
        id: blogs.id,
        slug: blogs.slug,
        status: blogs.status,
        publishedAt: blogs.publishedAt,
        readingTime: blogs.readingTime,
        coverImage: blogs.coverImage,
        tags: blogs.tags,
        viewCount: blogs.viewCount,
        favoriteCount: blogs.favoriteCount,
        shareCount: blogs.shareCount,
        translations: blogs.translations,
        authorName: users.name,
      })
      .from(blogs)
      .leftJoin(users, eq(blogs.authorId, users.id))
      .where(eq(blogs.slug, slug))
      .limit(1);

    const blog = rows[0];
    if (!blog || blog.status !== "PUBLISHED") return null;

    const [commentAgg] = await db
      .select({ total: count() })
      .from(comments)
      .where(and(eq(comments.blogId, blog.id), eq(comments.status, "APPROVED")));

    const tx = pickT<BlogTx>(blog.translations, lang, {
      title: "",
      excerpt: "",
      content: "",
    });

    return {
      id: blog.id,
      slug: blog.slug,
      publishedAt: blog.publishedAt ? blog.publishedAt.toISOString() : null,
      readingTime: blog.readingTime,
      coverImage: blog.coverImage,
      tags: blog.tags,
      title: tx.title,
      excerpt: tx.excerpt,
      content: tx.content,
      authorName: blog.authorName ?? null,
      viewCount: blog.viewCount,
      favoriteCount: blog.favoriteCount,
      shareCount: blog.shareCount,
      commentCount: Number(commentAgg?.total ?? 0),
    };
  }

  static async getPublishedBlogStub(slug: string) {
    const blog = await db.query.blogs.findFirst({
      where: eq(blogs.slug, slug),
      columns: {
        id: true,
        status: true,
        viewCount: true,
        favoriteCount: true,
      },
    });
    if (!blog || blog.status !== "PUBLISHED") {
      throw new ServiceError(404, "Not found");
    }
    return blog;
  }

  static async incrementViewCount(blogId: string): Promise<number> {
    const [updated] = await db
      .update(blogs)
      .set({ viewCount: sql`${blogs.viewCount} + 1` })
      .where(eq(blogs.id, blogId))
      .returning({ viewCount: blogs.viewCount });
    return updated?.viewCount ?? 0;
  }

  static async updateFavoriteCount(
    blogId: string,
    increment: boolean
  ): Promise<number> {
    const [updated] = await db
      .update(blogs)
      .set({
        favoriteCount: increment
          ? sql`${blogs.favoriteCount} + 1`
          : sql`GREATEST(${blogs.favoriteCount} - 1, 0)`,
      })
      .where(eq(blogs.id, blogId))
      .returning({ favoriteCount: blogs.favoriteCount });
    return updated?.favoriteCount ?? 0;
  }

  static async incrementShareCount(slug: string): Promise<number> {
    const blog = await this.getPublishedBlogStub(slug);
    const [updated] = await db
      .update(blogs)
      .set({ shareCount: sql`${blogs.shareCount} + 1` })
      .where(eq(blogs.id, blog.id))
      .returning({ shareCount: blogs.shareCount });
    return updated?.shareCount ?? 0;
  }

  static async getApprovedComments(blogId: string): Promise<CommentNode[]> {
    const rows = await db
      .select({
        id: comments.id,
        parentId: comments.parentId,
        authorName: comments.authorName,
        authorWebsite: comments.authorWebsite,
        body: comments.body,
        createdAt: comments.createdAt,
        isAiReply: comments.isAiReply,
      })
      .from(comments)
      .where(and(eq(comments.blogId, blogId), eq(comments.status, "APPROVED")))
      .orderBy(asc(comments.createdAt));

    return buildCommentTree(rows);
  }

  static async submitComment(args: {
    slug: string;
    input: CommentSubmitInput;
    sessionId: string;
    ipHash: string;
    userAgent: string | null;
  }) {
    const blog = await this.getPublishedBlogStub(args.slug);

    if (args.input.parentId) {
      const parent = await db.query.comments.findFirst({
        where: eq(comments.id, args.input.parentId),
        columns: { blogId: true },
      });
      if (!parent || parent.blogId !== blog.id) {
        throw new ServiceError(400, "Reply target not found");
      }
    }

    const [recentRes] = await db
      .select({ total: count() })
      .from(comments)
      .where(
        and(
          eq(comments.sessionId, args.sessionId),
          gte(comments.createdAt, new Date(Date.now() - RATE_WINDOW_MS))
        )
      );

    if (Number(recentRes?.total ?? 0) >= RATE_MAX) {
      throw new ServiceError(
        429,
        "You're commenting a bit fast. Take a breath and try again in a few minutes."
      );
    }

    const [created] = await db
      .insert(comments)
      .values({
        blogId: blog.id,
        parentId: args.input.parentId ?? null,
        authorName: args.input.authorName,
        authorEmail: args.input.authorEmail.toLowerCase(),
        authorWebsite: args.input.authorWebsite ?? null,
        body: args.input.body,
        status: "PENDING",
        sessionId: args.sessionId,
        ipHash: args.ipHash,
        userAgent: args.userAgent,
      })
      .returning();

    if (!created) {
      throw new ServiceError(500, "Failed to save comment");
    }

    const lang = args.input.lang ?? AiService.detectLanguage(created.body);

    if (process.env.OPENAI_API_KEY) {
      void this.runModerationAndReply({
        commentId: created.id,
        blogId: blog.id,
        slug: args.slug,
        lang,
      }).catch((err) => {
        console.error("[blog.comments] background AI work failed:", err);
      });
    }

    return {
      pending: true,
      id: created.id,
      message: process.env.OPENAI_API_KEY
        ? "Thanks! Your comment is being reviewed by our AI moderator and will appear in a moment."
        : "Thanks! Your comment has been submitted and is awaiting moderation.",
    };
  }

  private static async runModerationAndReply(args: {
    commentId: string;
    blogId: string;
    slug: string;
    lang: Language;
  }) {
    const comment = await db.query.comments.findFirst({
      where: eq(comments.id, args.commentId),
    });
    if (!comment) return;

    const verdict = await AiService.moderateComment(comment.body, args.lang);
    const channel = blogChannel(args.slug);
    const pusher = getPusherServer();

    if (!verdict.approved) {
      const status = verdict.recommendation === "SPAM" ? "SPAM" : "REJECTED";
      await db
        .update(comments)
        .set({ status })
        .where(eq(comments.id, args.commentId));

      if (pusher) {
        await pusher
          .trigger(channel, PUSHER_EVENTS.COMMENT_REJECTED, {
            id: args.commentId,
            reason:
              verdict.reason ??
              (status === "SPAM"
                ? "Looks like spam. Try without the links?"
                : "Your comment didn't pass automated moderation."),
          })
          .catch((err) => {
            console.warn("[pusher] rejection broadcast failed:", err);
          });
      }
      return;
    }

    const [approved] = await db
      .update(comments)
      .set({ status: "APPROVED" })
      .where(eq(comments.id, args.commentId))
      .returning();

    if (!approved) return;

    if (pusher) {
      await pusher
        .trigger(
          channel,
          PUSHER_EVENTS.COMMENT_NEW,
          publicCommentPayload(approved)
        )
        .catch((err) => {
          console.warn("[pusher] new-comment broadcast failed:", err);
        });
    }

    if (approved.isAiReply) return;

    const blogRows = await db
      .select({
        translations: blogs.translations,
        authorName: users.name,
      })
      .from(blogs)
      .leftJoin(users, eq(blogs.authorId, users.id))
      .where(eq(blogs.id, args.blogId))
      .limit(1);

    const blog = blogRows[0];
    if (!blog) return;

    const blogTx = pickT<BlogTx>(blog.translations, args.lang, {
      title: "",
      excerpt: "",
      content: "",
    });

    const profile = await db.query.profiles.findFirst();
    const authorName = profile?.name ?? blog.authorName ?? "Dedy";
    const authorEmail = profile?.email ?? "ai@dedypry.site";
    const authorWebsite = profile?.linkedin ?? null;

    const replyText = await AiService.generateBlogReply({
      blog: {
        title: blogTx.title,
        excerpt: blogTx.excerpt,
        contentPlain: AiService.htmlToPlainExcerpt(blogTx.content),
        authorName,
      },
      comment: { authorName: approved.authorName, body: approved.body },
      lang: args.lang,
    });

    if (!replyText) return;

    const [aiReply] = await db
      .insert(comments)
      .values({
        blogId: args.blogId,
        parentId: approved.id,
        authorName,
        authorEmail,
        authorWebsite,
        body: replyText,
        status: "APPROVED",
        isAiReply: true,
        aiModel: AiService.getModelName(),
        sessionId: "ai-assistant",
        ipHash: null,
        userAgent: null,
      })
      .returning();

    if (aiReply && pusher) {
      await pusher
        .trigger(
          channel,
          PUSHER_EVENTS.COMMENT_NEW,
          publicCommentPayload(aiReply)
        )
        .catch((err) => {
          console.warn("[pusher] AI reply broadcast failed:", err);
        });
    }
  }

  /* ─── Admin Blogs ───────────────────────────────────────── */

  static async listAdminBlogs() {
    const rows = await db
      .select()
      .from(blogs)
      .orderBy(desc(blogs.updatedAt));

    const commentCounts = await db
      .select({ blogId: comments.blogId, total: count() })
      .from(comments)
      .groupBy(comments.blogId);

    const countMap = new Map(
      commentCounts.map((r) => [r.blogId, Number(r.total)])
    );

    return rows.map((row) => ({
      ...row,
      commentCount: countMap.get(row.id) ?? 0,
    }));
  }

  static async getAdminBlog(id: string) {
    const item = await db.query.blogs.findFirst({
      where: eq(blogs.id, id),
    });
    if (!item) throw new ServiceError(404, "Not found");
    return item;
  }

  static async createBlog(input: BlogInput, authorId: string) {
    const exists = await db.query.blogs.findFirst({
      where: eq(blogs.slug, input.slug),
      columns: { id: true },
    });
    if (exists) {
      throw new ServiceError(409, `Slug "${input.slug}" already exists.`);
    }

    const [item] = await db
      .insert(blogs)
      .values({
        slug: input.slug,
        status: input.status,
        publishedAt:
          input.status === "PUBLISHED"
            ? input.publishedAt
              ? new Date(input.publishedAt)
              : new Date()
            : null,
        coverImage: input.coverImage || null,
        tags: input.tags,
        readingTime: computeReadingMinutes(input.translations.en.content),
        translations: input.translations,
        authorId,
      })
      .returning();

    return item!;
  }

  static async updateBlog(id: string, input: BlogInput) {
    const conflict = await db.query.blogs.findFirst({
      where: and(eq(blogs.slug, input.slug), ne(blogs.id, id)),
      columns: { id: true },
    });
    if (conflict) {
      throw new ServiceError(409, `Slug "${input.slug}" already exists.`);
    }

    const [item] = await db
      .update(blogs)
      .set({
        slug: input.slug,
        status: input.status,
        publishedAt:
          input.status === "PUBLISHED"
            ? input.publishedAt
              ? new Date(input.publishedAt)
              : new Date()
            : null,
        coverImage: input.coverImage || null,
        tags: input.tags,
        readingTime: computeReadingMinutes(input.translations.en.content),
        translations: input.translations,
      })
      .where(eq(blogs.id, id))
      .returning();

    if (!item) throw new ServiceError(404, "Not found");
    return item;
  }

  static async deleteBlog(id: string) {
    const [deleted] = await db
      .delete(blogs)
      .where(eq(blogs.id, id))
      .returning({ id: blogs.id });
    if (!deleted) throw new ServiceError(404, "Not found");
  }

  /* ─── Admin Comments ────────────────────────────────────── */

  static async listAdminComments(statusFilter?: string) {
    const validStatus =
      statusFilter === "PENDING" ||
      statusFilter === "APPROVED" ||
      statusFilter === "REJECTED" ||
      statusFilter === "SPAM"
        ? statusFilter
        : null;

    const rows = await db
      .select({
        id: comments.id,
        blogId: comments.blogId,
        blogSlug: blogs.slug,
        blogTranslations: blogs.translations,
        parentId: comments.parentId,
        authorName: comments.authorName,
        authorEmail: comments.authorEmail,
        authorWebsite: comments.authorWebsite,
        body: comments.body,
        status: comments.status,
        isAiReply: comments.isAiReply,
        aiModel: comments.aiModel,
        createdAt: comments.createdAt,
      })
      .from(comments)
      .leftJoin(blogs, eq(comments.blogId, blogs.id))
      .where(validStatus ? eq(comments.status, validStatus) : undefined)
      .orderBy(desc(comments.createdAt));

    return rows.map((row) => ({
      id: row.id,
      blogId: row.blogId,
      blogSlug: row.blogSlug ?? "",
      blogTitle: row.blogTranslations?.en?.title ?? row.blogSlug ?? "",
      parentId: row.parentId,
      authorName: row.authorName,
      authorEmail: row.authorEmail,
      authorWebsite: row.authorWebsite,
      body: row.body,
      status: row.status,
      isAiReply: row.isAiReply,
      aiModel: row.aiModel,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  static async updateCommentStatus(
    id: string,
    status: "PENDING" | "APPROVED" | "REJECTED" | "SPAM"
  ) {
    const [updated] = await db
      .update(comments)
      .set({ status })
      .where(eq(comments.id, id))
      .returning();
    if (!updated) throw new ServiceError(404, "Not found");
    return updated;
  }

  static async deleteComment(id: string) {
    const [deleted] = await db
      .delete(comments)
      .where(eq(comments.id, id))
      .returning({ id: comments.id });
    if (!deleted) throw new ServiceError(404, "Not found");
  }
}
