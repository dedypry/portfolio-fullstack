import { Elysia } from "elysia"
import { authGuard } from "../../plugins/authGuard"
import { parseInput, ServiceError } from "../../utils/errors"
import {
  getOrCreateSessionId,
  getRequestIp,
  hasFavorited,
  hashIdentifier,
  markViewedOnce,
  toggleFavorite,
  type ElysiaCookieJar,
} from "../../utils/tracking"
import { resolveLanguage } from "../../utils/translations"
import {
  blogCategorySchema,
  blogSchema,
  blogStatusUpdateSchema,
  commentStatusUpdateSchema,
  commentSubmitSchema,
  shareBodySchema,
} from "./model"
import { BlogService } from "./service"

const publicBlogRoutes = new Elysia({ prefix: "/blogs" })
  .get("/", async ({ query }) => {
    const lang = resolveLanguage(query.lang)
    const page = Number(query.page) || 1
    const pageSize = Number(query.pageSize) || 12
    const category =
      typeof query.category === "string" ? query.category : undefined
    const tag = typeof query.tag === "string" ? query.tag : undefined
    const q = typeof query.q === "string" ? query.q : undefined
    const result = await BlogService.listPublishedBlogs({
      lang,
      page,
      pageSize,
      categorySlug: category,
      tag,
      titleQuery: q,
    })
    return { lang, ...result }
  })
  .get("/tags", async () => ({
    tags: await BlogService.getPublishedBlogTags(),
  }))
  .get("/categories", async () => ({
    categories: await BlogService.getPublicBlogCategories(),
  }))
  .get("/trending", async ({ query }) => {
    const lang = resolveLanguage(query.lang)
    const limit = Number(query.limit) || 5
    const exclude =
      typeof query.exclude === "string" ? query.exclude : undefined
    const posts = await BlogService.getTrendingPublishedBlogs(
      lang,
      limit,
      exclude
    )
    return { posts }
  })
  .get("/:slug/related", async ({ params, query }) => {
    const lang = resolveLanguage(query.lang)
    const limit = Number(query.limit) || 5
    const posts = await BlogService.getRelatedPublishedBlogs(
      params.slug,
      lang,
      limit
    )
    return { posts }
  })
  .get("/:slug", async ({ params, query, cookie }) => {
    const lang = resolveLanguage(query.lang)
    const post = await BlogService.getBlogBySlug(params.slug, lang)
    if (!post) throw new ServiceError(404, "Not found")

    const blogComments = await BlogService.getApprovedComments(post.id)
    const favorited = hasFavorited(
      cookie as unknown as ElysiaCookieJar,
      post.id
    )

    return {
      post,
      comments: blogComments,
      isFavorited: favorited,
    }
  })
  .post("/:slug/view", async ({ params, cookie }) => {
    const blog = await BlogService.getPublishedBlogStub(params.slug)
    const alreadyCounted = markViewedOnce(
      cookie as unknown as ElysiaCookieJar,
      blog.id
    )
    if (alreadyCounted) {
      return { viewCount: blog.viewCount, counted: false }
    }
    const viewCount = await BlogService.incrementViewCount(blog.id)
    return { viewCount, counted: true }
  })
  .get("/:slug/favorite", async ({ params, cookie }) => {
    const blog = await BlogService.getPublishedBlogStub(params.slug)
    return {
      favoriteCount: blog.favoriteCount,
      isFavorited: hasFavorited(cookie as unknown as ElysiaCookieJar, blog.id),
    }
  })
  .post("/:slug/favorite", async ({ params, cookie }) => {
    const blog = await BlogService.getPublishedBlogStub(params.slug)
    const isFavoritedNow = toggleFavorite(
      cookie as unknown as ElysiaCookieJar,
      blog.id
    )
    const favoriteCount = await BlogService.updateFavoriteCount(
      blog.id,
      isFavoritedNow
    )
    return { favoriteCount, isFavorited: isFavoritedNow }
  })
  .post("/:slug/share", async ({ params, body }) => {
    const parsed = shareBodySchema.safeParse(body ?? {})
    const channel = parsed.success ? (parsed.data?.channel ?? "other") : "other"
    const shareCount = await BlogService.incrementShareCount(params.slug)
    return { shareCount, channel }
  })
  .get("/:slug/comments", async ({ params }) => {
    const blog = await BlogService.getPublishedBlogStub(params.slug)
    const list = await BlogService.getApprovedComments(blog.id)
    return { comments: list }
  })
  .post("/:slug/comments", async ({ params, body, cookie, request, set }) => {
    const input = parseInput(commentSubmitSchema, body)
    const sessionId = getOrCreateSessionId(cookie as unknown as ElysiaCookieJar)
    const ipHash = hashIdentifier(getRequestIp(request))
    const userAgent = request.headers.get("user-agent")?.slice(0, 300) ?? null

    const result = await BlogService.submitComment({
      slug: params.slug,
      input,
      sessionId,
      ipHash,
      userAgent,
    })

    set.status = 201
    return result
  })

const adminBlogRoutes = new Elysia({ prefix: "/admin" })
  .use(authGuard)
  .get("/blogs", async ({ query }) => {
    const page = Math.max(1, Number(query.page) || 1)
    const pageSize = Math.min(50, Math.max(1, Number(query.pageSize) || 10))
    return BlogService.listAdminBlogs({ page, pageSize })
  })
  .get("/blogs/:id", async ({ params }) => ({
    item: await BlogService.getAdminBlog(params.id),
  }))
  .post("/blogs", async ({ body, adminUser, set }) => {
    const input = parseInput(blogSchema, body)
    const item = await BlogService.createBlog(input, adminUser!.id)
    set.status = 201
    return { item }
  })
  .put("/blogs/:id", async ({ params, body }) => {
    const input = parseInput(blogSchema, body)
    return { item: await BlogService.updateBlog(params.id, input) }
  })
  .patch("/blogs/:id/status", async ({ params, body }) => {
    const { status } = parseInput(blogStatusUpdateSchema, body)
    return { item: await BlogService.updateBlogStatus(params.id, status) }
  })
  .delete("/blogs/:id", async ({ params }) => {
    await BlogService.deleteBlog(params.id)
    return { ok: true }
  })
  .get("/blog-categories", async () => ({
    items: await BlogService.listAdminBlogCategories(),
  }))
  .post("/blog-categories", async ({ body, set }) => {
    const input = parseInput(blogCategorySchema, body)
    const item = await BlogService.createBlogCategory(input)
    set.status = 201
    return { item }
  })
  .put("/blog-categories/:id", async ({ params, body }) => {
    const input = parseInput(blogCategorySchema, body)
    return { item: await BlogService.updateBlogCategory(params.id, input) }
  })
  .delete("/blog-categories/:id", async ({ params }) => {
    await BlogService.deleteBlogCategory(params.id)
    return { ok: true }
  })
  .get("/comments", async ({ query }) => ({
    items: await BlogService.listAdminComments(query.status),
  }))
  .patch("/comments/:id", async ({ params, body }) => {
    const { status } = parseInput(commentStatusUpdateSchema, body)
    return { item: await BlogService.updateCommentStatus(params.id, status) }
  })
  .delete("/comments/:id", async ({ params }) => {
    await BlogService.deleteComment(params.id)
    return { ok: true }
  })

export const blogModule = new Elysia()
  .use(publicBlogRoutes)
  .use(adminBlogRoutes)
