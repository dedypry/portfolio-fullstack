import { and, asc, count, desc, eq, gte, ilike, lte, ne, or, sql } from "drizzle-orm"
import { db } from "../../db"
import {
  blogCategories,
  blogs,
  comments,
  users,
  type BlogTx,
} from "../../db/schema"
import { ServiceError } from "../../utils/errors"
import { blogChannel, getPusherServer, PUSHER_EVENTS } from "../../utils/pusher"
import { broadcastBlogEvent } from "../../utils/wsBroadcast"
import { pickT, type Language } from "../../utils/translations"
import { AiService } from "../ai/service"
import type {
  AdminBlogCategory,
  BlogCategoryInput,
  BlogDetail,
  BlogInput,
  BlogListItem,
  CommentNode,
  CommentSubmitInput,
  PublicBlogCategory,
} from "./model"

function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

function serializeBlogCategory(
  row: typeof blogCategories.$inferSelect
): AdminBlogCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    parentId: row.parentId,
    order: row.order,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function serializePublicBlogCategory(
  row: typeof blogCategories.$inferSelect
): PublicBlogCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    parentId: row.parentId,
  }
}

function mapPublishedRowToListItem(
  row: {
    id: string
    slug: string
    categoryId: string | null
    publishedAt: Date | null
    readingTime: number | null
    coverImage: string | null
    tags: string[]
    viewCount: number
    favoriteCount: number
    shareCount: number
    translations: { en: BlogTx; id: BlogTx }
    categorySlug: string | null
    categoryName: string | null
  },
  lang: Language,
  commentCount: number
): BlogListItem {
  const tx = pickT<BlogTx>(row.translations, lang, {
    title: "",
    excerpt: "",
    content: "",
  })
  return {
    id: row.id,
    slug: row.slug,
    categoryId: row.categoryId,
    categorySlug: row.categorySlug,
    categoryName: row.categoryName,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    readingTime: row.readingTime,
    coverImage: row.coverImage,
    tags: row.tags,
    title: tx.title,
    excerpt: tx.excerpt,
    viewCount: row.viewCount,
    favoriteCount: row.favoriteCount,
    shareCount: row.shareCount,
    commentCount,
  }
}

const RATE_WINDOW_MS = 60 * 60 * 1000
const RATE_MAX = 5

function computeReadingMinutes(html: string): number {
  const plain = html.replace(/<[^>]+>/g, " ").trim()
  const words = plain ? plain.split(/\s+/).length : 0
  return Math.max(1, Math.round(words / 200))
}

function buildCommentTree(
  rows: {
    id: string
    parentId: string | null
    authorName: string
    authorWebsite: string | null
    body: string
    createdAt: Date
    isAiReply: boolean
  }[]
): CommentNode[] {
  const byId = new Map<string, CommentNode>()
  const roots: CommentNode[] = []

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
    })
  }

  for (const row of rows) {
    const node = byId.get(row.id)!
    if (row.parentId && byId.has(row.parentId)) {
      byId.get(row.parentId)!.replies.push(node)
    } else {
      roots.push(node)
    }
  }

  // Sort top-level comments newest first
  roots.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )

  // Sort replies under each comment oldest first for chronological reading
  const sortReplies = (nodes: CommentNode[]) => {
    for (const n of nodes) {
      n.replies.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      )
      sortReplies(n.replies)
    }
  }
  sortReplies(roots)

  return roots
}

function publicCommentPayload(c: {
  id: string
  parentId: string | null
  authorName: string
  authorWebsite: string | null
  body: string
  createdAt: Date
  isAiReply: boolean
}) {
  return {
    id: c.id,
    parentId: c.parentId,
    authorName: c.authorName,
    authorWebsite: c.authorWebsite,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    isAiReply: c.isAiReply,
  }
}

function buildPublishedBlogWhere(args: {
  now: Date
  categorySlug?: string
  tag?: string
  titleQuery?: string
}) {
  const conditions = [
    eq(blogs.status, "PUBLISHED"),
    lte(blogs.publishedAt, args.now),
  ]

  if (args.categorySlug?.trim()) {
    conditions.push(eq(blogCategories.slug, args.categorySlug.trim()))
  }

  const tag = args.tag?.trim()
  if (tag) {
    conditions.push(
      sql`exists (
        select 1
        from unnest(${blogs.tags}) as tag_item
        where lower(trim(tag_item)) = lower(${tag})
      )`
    )
  }

  const title = args.titleQuery?.trim()
  if (title) {
    const pattern = `%${title}%`
    conditions.push(
      or(
        ilike(sql`${blogs.translations} #>> '{en,title}'`, pattern),
        ilike(sql`${blogs.translations} #>> '{id,title}'`, pattern)
      )!
    )
  }

  return and(...conditions)
}

async function mapPublishedRowsWithComments(
  rows: Parameters<typeof mapPublishedRowToListItem>[0][],
  lang: Language
): Promise<BlogListItem[]> {
  if (rows.length === 0) return []

  const approvedCounts = await db
    .select({
      blogId: comments.blogId,
      total: count(),
    })
    .from(comments)
    .where(eq(comments.status, "APPROVED"))
    .groupBy(comments.blogId)

  const countMap = new Map(
    approvedCounts.map((r) => [r.blogId, Number(r.total)])
  )

  return rows.map((b) =>
    mapPublishedRowToListItem(
      {
        ...b,
        categorySlug: b.categorySlug ?? null,
        categoryName: b.categoryName ?? null,
      },
      lang,
      countMap.get(b.id) ?? 0
    )
  )
}

export abstract class BlogService {
  /* ─── Public Queries & Engagement ───────────────────────── */

  static async listPublishedBlogs(args: {
    lang: Language
    page?: number
    pageSize?: number
    categorySlug?: string
    tag?: string
    titleQuery?: string
  }): Promise<{
    posts: BlogListItem[]
    page: number
    pageSize: number
    total: number
    totalPages: number
  }> {
    const now = new Date()
    const pageSize = Math.min(24, Math.max(1, args.pageSize ?? 12))
    const page = Math.max(1, args.page ?? 1)
    const where = buildPublishedBlogWhere({
      now,
      categorySlug: args.categorySlug,
      tag: args.tag,
      titleQuery: args.titleQuery,
    })

    try {
      const [{ total: totalRaw }] = await db
        .select({ total: count() })
        .from(blogs)
        .leftJoin(blogCategories, eq(blogs.categoryId, blogCategories.id))
        .where(where)

      const total = Number(totalRaw ?? 0)
      const totalPages = Math.max(1, Math.ceil(total / pageSize))
      const safePage = Math.min(page, totalPages)
      const offset = (safePage - 1) * pageSize

      const rows = await db
        .select({
          id: blogs.id,
          slug: blogs.slug,
          categoryId: blogs.categoryId,
          publishedAt: blogs.publishedAt,
          readingTime: blogs.readingTime,
          coverImage: blogs.coverImage,
          tags: blogs.tags,
          viewCount: blogs.viewCount,
          favoriteCount: blogs.favoriteCount,
          shareCount: blogs.shareCount,
          translations: blogs.translations,
          categorySlug: blogCategories.slug,
          categoryName: blogCategories.name,
        })
        .from(blogs)
        .leftJoin(blogCategories, eq(blogs.categoryId, blogCategories.id))
        .where(where)
        .orderBy(desc(blogs.publishedAt))
        .limit(pageSize)
        .offset(offset)

      const posts = await mapPublishedRowsWithComments(rows, args.lang)

      return {
        posts,
        page: safePage,
        pageSize,
        total,
        totalPages,
      }
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[blog.listPublishedBlogs] DB query failed:", err)
      }
      return {
        posts: [],
        page: 1,
        pageSize,
        total: 0,
        totalPages: 1,
      }
    }
  }

  static async getPublishedBlogTags(): Promise<string[]> {
    const now = new Date()
    const rows = await db
      .select({ tags: blogs.tags })
      .from(blogs)
      .where(
        and(eq(blogs.status, "PUBLISHED"), lte(blogs.publishedAt, now))
      )

    const set = new Set<string>()
    for (const row of rows) {
      for (const tag of row.tags) {
        const trimmed = tag.trim()
        if (trimmed) set.add(trimmed)
      }
    }

    return [...set].sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" })
    )
  }

  static async getPublishedBlogs(lang: Language): Promise<BlogListItem[]> {
    try {
      const now = new Date()
      const rows = await db
        .select({
          id: blogs.id,
          slug: blogs.slug,
          categoryId: blogs.categoryId,
          publishedAt: blogs.publishedAt,
          readingTime: blogs.readingTime,
          coverImage: blogs.coverImage,
          tags: blogs.tags,
          viewCount: blogs.viewCount,
          favoriteCount: blogs.favoriteCount,
          shareCount: blogs.shareCount,
          translations: blogs.translations,
          categorySlug: blogCategories.slug,
          categoryName: blogCategories.name,
        })
        .from(blogs)
        .leftJoin(blogCategories, eq(blogs.categoryId, blogCategories.id))
        .where(and(eq(blogs.status, "PUBLISHED"), lte(blogs.publishedAt, now)))
        .orderBy(desc(blogs.publishedAt))

      return mapPublishedRowsWithComments(rows, lang)
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[blog.getPublishedBlogs] DB query failed:", err)
      }
      return []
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
        categoryId: blogs.categoryId,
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
        categorySlug: blogCategories.slug,
        categoryName: blogCategories.name,
      })
      .from(blogs)
      .leftJoin(users, eq(blogs.authorId, users.id))
      .leftJoin(blogCategories, eq(blogs.categoryId, blogCategories.id))
      .where(eq(blogs.slug, slug))
      .limit(1)

    const blog = rows[0]
    if (!blog || blog.status !== "PUBLISHED") return null

    const [commentAgg] = await db
      .select({ total: count() })
      .from(comments)
      .where(and(eq(comments.blogId, blog.id), eq(comments.status, "APPROVED")))

    const tx = pickT<BlogTx>(blog.translations, lang, {
      title: "",
      excerpt: "",
      content: "",
    })

    return {
      id: blog.id,
      slug: blog.slug,
      categoryId: blog.categoryId,
      categorySlug: blog.categorySlug ?? null,
      categoryName: blog.categoryName ?? null,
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
    }
  }

  static async getPublicBlogCategories(): Promise<PublicBlogCategory[]> {
    const rows = await db
      .select()
      .from(blogCategories)
      .orderBy(asc(blogCategories.order), asc(blogCategories.name))
    return rows.map(serializePublicBlogCategory)
  }

  static async getTrendingPublishedBlogs(
    lang: Language,
    limit = 5,
    excludeSlug?: string
  ): Promise<BlogListItem[]> {
    const now = new Date()
    const cap = Math.min(10, Math.max(1, limit))

    const rows = await db
      .select({
        id: blogs.id,
        slug: blogs.slug,
        categoryId: blogs.categoryId,
        publishedAt: blogs.publishedAt,
        readingTime: blogs.readingTime,
        coverImage: blogs.coverImage,
        tags: blogs.tags,
        viewCount: blogs.viewCount,
        favoriteCount: blogs.favoriteCount,
        shareCount: blogs.shareCount,
        translations: blogs.translations,
        categorySlug: blogCategories.slug,
        categoryName: blogCategories.name,
      })
      .from(blogs)
      .leftJoin(blogCategories, eq(blogs.categoryId, blogCategories.id))
      .where(
        and(
          eq(blogs.status, "PUBLISHED"),
          lte(blogs.publishedAt, now),
          excludeSlug ? ne(blogs.slug, excludeSlug) : undefined
        )
      )
      .orderBy(desc(blogs.viewCount), desc(blogs.publishedAt))
      .limit(cap)

    if (rows.length === 0) return []

    const commentCounts = await db
      .select({ blogId: comments.blogId, total: count() })
      .from(comments)
      .where(eq(comments.status, "APPROVED"))
      .groupBy(comments.blogId)

    const countMap = new Map(
      commentCounts.map((r) => [r.blogId, Number(r.total)])
    )

    return rows.map((b) =>
      mapPublishedRowToListItem(
        {
          ...b,
          categorySlug: b.categorySlug ?? null,
          categoryName: b.categoryName ?? null,
        },
        lang,
        countMap.get(b.id) ?? 0
      )
    )
  }

  static async getRelatedPublishedBlogs(
    slug: string,
    lang: Language,
    limit = 5
  ): Promise<BlogListItem[]> {
    const current = await db.query.blogs.findFirst({
      where: eq(blogs.slug, slug),
      columns: { id: true, categoryId: true, status: true },
    })
    if (!current || current.status !== "PUBLISHED" || !current.categoryId) {
      return []
    }

    const now = new Date()
    const cap = Math.min(10, Math.max(1, limit))

    const rows = await db
      .select({
        id: blogs.id,
        slug: blogs.slug,
        categoryId: blogs.categoryId,
        publishedAt: blogs.publishedAt,
        readingTime: blogs.readingTime,
        coverImage: blogs.coverImage,
        tags: blogs.tags,
        viewCount: blogs.viewCount,
        favoriteCount: blogs.favoriteCount,
        shareCount: blogs.shareCount,
        translations: blogs.translations,
        categorySlug: blogCategories.slug,
        categoryName: blogCategories.name,
      })
      .from(blogs)
      .leftJoin(blogCategories, eq(blogs.categoryId, blogCategories.id))
      .where(
        and(
          eq(blogs.status, "PUBLISHED"),
          lte(blogs.publishedAt, now),
          eq(blogs.categoryId, current.categoryId),
          ne(blogs.id, current.id)
        )
      )
      .orderBy(desc(blogs.publishedAt))
      .limit(cap)

    if (rows.length === 0) return []

    const commentCounts = await db
      .select({ blogId: comments.blogId, total: count() })
      .from(comments)
      .where(eq(comments.status, "APPROVED"))
      .groupBy(comments.blogId)

    const countMap = new Map(
      commentCounts.map((r) => [r.blogId, Number(r.total)])
    )

    return rows.map((b) =>
      mapPublishedRowToListItem(
        {
          ...b,
          categorySlug: b.categorySlug ?? null,
          categoryName: b.categoryName ?? null,
        },
        lang,
        countMap.get(b.id) ?? 0
      )
    )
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
    })
    if (!blog || blog.status !== "PUBLISHED") {
      throw new ServiceError(404, "Not found")
    }
    return blog
  }

  static async incrementViewCount(blogId: string): Promise<number> {
    const [updated] = await db
      .update(blogs)
      .set({ viewCount: sql`${blogs.viewCount} + 1` })
      .where(eq(blogs.id, blogId))
      .returning({ viewCount: blogs.viewCount })
    return updated?.viewCount ?? 0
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
      .returning({ favoriteCount: blogs.favoriteCount })
    return updated?.favoriteCount ?? 0
  }

  static async incrementShareCount(slug: string): Promise<number> {
    const blog = await this.getPublishedBlogStub(slug)
    const [updated] = await db
      .update(blogs)
      .set({ shareCount: sql`${blogs.shareCount} + 1` })
      .where(eq(blogs.id, blog.id))
      .returning({ shareCount: blogs.shareCount })
    return updated?.shareCount ?? 0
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
      .orderBy(asc(comments.createdAt))

    return buildCommentTree(rows)
  }

  static async submitComment(args: {
    slug: string
    input: CommentSubmitInput
    sessionId: string
    ipHash: string
    userAgent: string | null
  }) {
    const blog = await this.getPublishedBlogStub(args.slug)

    if (args.input.parentId) {
      const parent = await db.query.comments.findFirst({
        where: eq(comments.id, args.input.parentId),
        columns: { blogId: true },
      })
      if (!parent || parent.blogId !== blog.id) {
        throw new ServiceError(400, "Reply target not found")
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
      )

    if (Number(recentRes?.total ?? 0) >= RATE_MAX) {
      throw new ServiceError(
        429,
        "You're commenting a bit fast. Take a breath and try again in a few minutes."
      )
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
      .returning()

    if (!created) {
      throw new ServiceError(500, "Failed to save comment")
    }

    const lang = args.input.lang ?? AiService.detectLanguage(created.body)

    if (process.env.OPENAI_API_KEY) {
      void this.runModerationAndReply({
        commentId: created.id,
        blogId: blog.id,
        slug: args.slug,
        lang,
      }).catch((err) => {
        console.error("[blog.comments] background AI work failed:", err)
      })
    }

    return {
      pending: true,
      id: created.id,
      message: process.env.OPENAI_API_KEY
        ? "Thanks! Your comment is being reviewed by our AI moderator and will appear in a moment."
        : "Thanks! Your comment has been submitted and is awaiting moderation.",
    }
  }

  private static async runModerationAndReply(args: {
    commentId: string
    blogId: string
    slug: string
    lang: Language
  }) {
    const comment = await db.query.comments.findFirst({
      where: eq(comments.id, args.commentId),
    })
    if (!comment) return

    const verdict = await AiService.moderateComment(comment.body, args.lang)
    const channel = blogChannel(args.slug)
    const pusher = getPusherServer()

    if (!verdict.approved) {
      const status = verdict.recommendation === "SPAM" ? "SPAM" : "REJECTED"
      await db
        .update(comments)
        .set({ status })
        .where(eq(comments.id, args.commentId))

      const rejectReason =
        verdict.reason ??
        (status === "SPAM"
          ? "Looks like spam. Try without the links?"
          : "Your comment didn't pass automated moderation.")

      broadcastBlogEvent(args.slug, "comment:rejected", {
        id: args.commentId,
        reason: rejectReason,
      })

      if (pusher) {
        await pusher
          .trigger(channel, PUSHER_EVENTS.COMMENT_REJECTED, {
            id: args.commentId,
            reason: rejectReason,
          })
          .catch((err) => {
            console.warn("[pusher] rejection broadcast failed:", err)
          })
      }
      return
    }

    const [approved] = await db
      .update(comments)
      .set({ status: "APPROVED" })
      .where(eq(comments.id, args.commentId))
      .returning()

    if (!approved) return

    const payload = publicCommentPayload(approved)
    broadcastBlogEvent(args.slug, "comment:new", payload)

    if (pusher) {
      await pusher
        .trigger(channel, PUSHER_EVENTS.COMMENT_NEW, payload)
        .catch((err) => {
          console.warn("[pusher] new-comment broadcast failed:", err)
        })
    }

    if (approved.isAiReply) return

    const blogRows = await db
      .select({
        translations: blogs.translations,
        authorName: users.name,
      })
      .from(blogs)
      .leftJoin(users, eq(blogs.authorId, users.id))
      .where(eq(blogs.id, args.blogId))
      .limit(1)

    const blog = blogRows[0]
    if (!blog) return

    const blogTx = pickT<BlogTx>(blog.translations, args.lang, {
      title: "",
      excerpt: "",
      content: "",
    })

    const profile = await db.query.profiles.findFirst()
    const authorName = profile?.name ?? blog.authorName ?? "Dedy"
    const authorEmail = profile?.email ?? "ai@dedypry.site"
    const authorWebsite = profile?.linkedin ?? null

    const replyText = await AiService.generateBlogReply({
      blog: {
        title: blogTx.title,
        excerpt: blogTx.excerpt,
        contentPlain: AiService.htmlToPlainExcerpt(blogTx.content),
        authorName,
      },
      comment: { authorName: approved.authorName, body: approved.body },
      lang: args.lang,
    })

    if (!replyText) return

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
      .returning()

    if (aiReply && pusher) {
      await pusher
        .trigger(
          channel,
          PUSHER_EVENTS.COMMENT_NEW,
          publicCommentPayload(aiReply)
        )
        .catch((err) => {
          console.warn("[pusher] AI reply broadcast failed:", err)
        })
    }
  }

  /* ─── Admin Blogs ───────────────────────────────────────── */

  static async listAdminBlogs(opts: { page: number; pageSize: number }) {
    const page = Math.max(1, opts.page)
    const pageSize = Math.min(50, Math.max(1, opts.pageSize))
    const offset = (page - 1) * pageSize

    const [rows, totalRow, commentCounts] = await Promise.all([
      db
        .select({
          blog: blogs,
          categoryName: blogCategories.name,
        })
        .from(blogs)
        .leftJoin(blogCategories, eq(blogs.categoryId, blogCategories.id))
        .orderBy(desc(blogs.updatedAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ total: count() }).from(blogs),
      db
        .select({ blogId: comments.blogId, total: count() })
        .from(comments)
        .groupBy(comments.blogId),
    ])

    const total = Number(totalRow[0]?.total ?? 0)
    const totalPages = Math.max(1, Math.ceil(total / pageSize))

    const countMap = new Map(
      commentCounts.map((r) => [r.blogId, Number(r.total)])
    )

    const items = rows.map((row) => ({
      ...row.blog,
      categoryName: row.categoryName ?? null,
      publishedAt: row.blog.publishedAt
        ? row.blog.publishedAt.toISOString()
        : null,
      createdAt: row.blog.createdAt.toISOString(),
      updatedAt: row.blog.updatedAt.toISOString(),
      commentCount: countMap.get(row.blog.id) ?? 0,
    }))

    return { items, total, page, pageSize, totalPages }
  }

  static async updateBlogStatus(
    id: string,
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED"
  ) {
    const existing = await db.query.blogs.findFirst({
      where: eq(blogs.id, id),
    })
    if (!existing) throw new ServiceError(404, "Not found")

    const publishedAt =
      status === "PUBLISHED" ? (existing.publishedAt ?? new Date()) : null

    const [item] = await db
      .update(blogs)
      .set({ status, publishedAt })
      .where(eq(blogs.id, id))
      .returning()

    if (!item) throw new ServiceError(404, "Not found")

    return {
      ...item,
      publishedAt: item.publishedAt ? item.publishedAt.toISOString() : null,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    }
  }

  static async getAdminBlog(id: string) {
    const item = await db.query.blogs.findFirst({
      where: eq(blogs.id, id),
    })
    if (!item) throw new ServiceError(404, "Not found")
    return {
      ...item,
      publishedAt: item.publishedAt ? item.publishedAt.toISOString() : null,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    }
  }

  static async createBlog(input: BlogInput, authorId: string) {
    const exists = await db.query.blogs.findFirst({
      where: eq(blogs.slug, input.slug),
      columns: { id: true },
    })
    if (exists) {
      throw new ServiceError(409, `Slug "${input.slug}" already exists.`)
    }

    if (input.categoryId) {
      const cat = await db.query.blogCategories.findFirst({
        where: eq(blogCategories.id, input.categoryId),
        columns: { id: true },
      })
      if (!cat) throw new ServiceError(400, "Category not found")
    }

    const [item] = await db
      .insert(blogs)
      .values({
        slug: input.slug,
        categoryId: input.categoryId ?? null,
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
      .returning()

    return item!
  }

  static async updateBlog(id: string, input: BlogInput) {
    const conflict = await db.query.blogs.findFirst({
      where: and(eq(blogs.slug, input.slug), ne(blogs.id, id)),
      columns: { id: true },
    })
    if (conflict) {
      throw new ServiceError(409, `Slug "${input.slug}" already exists.`)
    }

    if (input.categoryId) {
      const cat = await db.query.blogCategories.findFirst({
        where: eq(blogCategories.id, input.categoryId),
        columns: { id: true },
      })
      if (!cat) throw new ServiceError(400, "Category not found")
    }

    const [item] = await db
      .update(blogs)
      .set({
        slug: input.slug,
        categoryId: input.categoryId ?? null,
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
      .returning()

    if (!item) throw new ServiceError(404, "Not found")
    return item
  }

  static async deleteBlog(id: string) {
    const [deleted] = await db
      .delete(blogs)
      .where(eq(blogs.id, id))
      .returning({ id: blogs.id })
    if (!deleted) throw new ServiceError(404, "Not found")
  }

  /* ─── Admin Blog Categories ─────────────────────────────── */

  static async listAdminBlogCategories(): Promise<AdminBlogCategory[]> {
    const rows = await db
      .select()
      .from(blogCategories)
      .orderBy(asc(blogCategories.order), asc(blogCategories.name))
    return rows.map(serializeBlogCategory)
  }

  static async createBlogCategory(
    input: BlogCategoryInput
  ): Promise<AdminBlogCategory> {
    const slug = input.slug?.trim() || slugifyCategory(input.name)
    if (!slug) throw new ServiceError(400, "Invalid category slug")

    const slugTaken = await db.query.blogCategories.findFirst({
      where: eq(blogCategories.slug, slug),
      columns: { id: true },
    })
    if (slugTaken) {
      throw new ServiceError(409, `Slug "${slug}" already exists.`)
    }

    if (input.parentId) {
      const parent = await db.query.blogCategories.findFirst({
        where: eq(blogCategories.id, input.parentId),
        columns: { id: true },
      })
      if (!parent) throw new ServiceError(400, "Parent category not found")
    }

    const [item] = await db
      .insert(blogCategories)
      .values({
        name: input.name.trim(),
        slug,
        parentId: input.parentId ?? null,
        order: input.order ?? 0,
      })
      .returning()

    return serializeBlogCategory(item!)
  }

  static async updateBlogCategory(
    id: string,
    input: BlogCategoryInput
  ): Promise<AdminBlogCategory> {
    const existing = await db.query.blogCategories.findFirst({
      where: eq(blogCategories.id, id),
    })
    if (!existing) throw new ServiceError(404, "Not found")

    const slug = input.slug?.trim() || slugifyCategory(input.name)
    if (!slug) throw new ServiceError(400, "Invalid category slug")

    const slugConflict = await db.query.blogCategories.findFirst({
      where: and(eq(blogCategories.slug, slug), ne(blogCategories.id, id)),
      columns: { id: true },
    })
    if (slugConflict) {
      throw new ServiceError(409, `Slug "${slug}" already exists.`)
    }

    const parentId = input.parentId ?? null
    if (parentId) {
      if (parentId === id) {
        throw new ServiceError(400, "Category cannot be its own parent")
      }
      const parent = await db.query.blogCategories.findFirst({
        where: eq(blogCategories.id, parentId),
        columns: { id: true },
      })
      if (!parent) throw new ServiceError(400, "Parent category not found")

      let cursor: string | null = parentId
      const guard = new Set<string>()
      while (cursor) {
        if (cursor === id) {
          throw new ServiceError(400, "Circular parent reference")
        }
        if (guard.has(cursor)) break
        guard.add(cursor)
        const row = await db.query.blogCategories.findFirst({
          where: eq(blogCategories.id, cursor),
          columns: { parentId: true },
        })
        cursor = row?.parentId ?? null
      }
    }

    const [item] = await db
      .update(blogCategories)
      .set({
        name: input.name.trim(),
        slug,
        parentId,
        order: input.order ?? existing.order,
      })
      .where(eq(blogCategories.id, id))
      .returning()

    if (!item) throw new ServiceError(404, "Not found")
    return serializeBlogCategory(item)
  }

  static async deleteBlogCategory(id: string) {
    const existing = await db.query.blogCategories.findFirst({
      where: eq(blogCategories.id, id),
      columns: { id: true },
    })
    if (!existing) throw new ServiceError(404, "Not found")

    const [child] = await db
      .select({ id: blogCategories.id })
      .from(blogCategories)
      .where(eq(blogCategories.parentId, id))
      .limit(1)
    if (child) {
      throw new ServiceError(
        409,
        "Remove or reassign child categories before deleting."
      )
    }

    const [inUse] = await db
      .select({ id: blogs.id })
      .from(blogs)
      .where(eq(blogs.categoryId, id))
      .limit(1)
    if (inUse) {
      throw new ServiceError(
        409,
        "Category is assigned to blog posts. Reassign posts first."
      )
    }

    await db.delete(blogCategories).where(eq(blogCategories.id, id))
  }

  /* ─── Admin Comments ────────────────────────────────────── */

  static async listAdminComments(statusFilter?: string) {
    const validStatus =
      statusFilter === "PENDING" ||
      statusFilter === "APPROVED" ||
      statusFilter === "REJECTED" ||
      statusFilter === "SPAM"
        ? statusFilter
        : null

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
      .orderBy(desc(comments.createdAt))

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
    }))
  }

  static async updateCommentStatus(
    id: string,
    status: "PENDING" | "APPROVED" | "REJECTED" | "SPAM"
  ) {
    const [updated] = await db
      .update(comments)
      .set({ status })
      .where(eq(comments.id, id))
      .returning()
    if (!updated) throw new ServiceError(404, "Not found")
    return updated
  }

  static async deleteComment(id: string) {
    const [deleted] = await db
      .delete(comments)
      .where(eq(comments.id, id))
      .returning({ id: comments.id })
    if (!deleted) throw new ServiceError(404, "Not found")
  }
}
