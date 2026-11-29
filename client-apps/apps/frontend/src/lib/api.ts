import {
  httpClient,
  type BlogDetail,
  type BlogListItem,
  type BlogListPageResponse,
  type CommentNode,
  type Language,
  type PortfolioResponse,
  type PublicBlogCategory,
} from "@repo/libs"

export async function fetchPortfolio(
  lang: Language
): Promise<PortfolioResponse> {
  const res = await httpClient.get<PortfolioResponse>("/portfolio", {
    params: { lang },
  })
  return res.data
}

export async function fetchBlogListPage(args: {
  lang: Language
  page?: number
  pageSize?: number
  category?: string
  tag?: string
  q?: string
}): Promise<BlogListPageResponse> {
  const res = await httpClient.get<BlogListPageResponse>("/blogs", {
    params: {
      lang: args.lang,
      page: args.page ?? 1,
      pageSize: args.pageSize ?? 12,
      category: args.category || undefined,
      tag: args.tag || undefined,
      q: args.q?.trim() || undefined,
    },
  })
  return res.data
}

export async function fetchBlogTags(): Promise<string[]> {
  const res = await httpClient.get<{ tags: string[] }>("/blogs/tags")
  return res.data.tags
}

export async function fetchBlogCategories(): Promise<PublicBlogCategory[]> {
  const res = await httpClient.get<{ categories: PublicBlogCategory[] }>(
    "/blogs/categories"
  )
  return res.data.categories
}

export async function fetchTrendingBlogs(
  lang: Language,
  options?: { limit?: number; excludeSlug?: string }
): Promise<BlogListItem[]> {
  const res = await httpClient.get<{ posts: BlogListItem[] }>("/blogs/trending", {
    params: {
      lang,
      limit: options?.limit ?? 5,
      exclude: options?.excludeSlug,
    },
  })
  return res.data.posts
}

export async function fetchRelatedBlogs(
  slug: string,
  lang: Language,
  limit = 5
): Promise<BlogListItem[]> {
  const res = await httpClient.get<{ posts: BlogListItem[] }>(
    `/blogs/${encodeURIComponent(slug)}/related`,
    { params: { lang, limit } }
  )
  return res.data.posts
}

export async function fetchBlogDetail(
  slug: string,
  lang: Language
): Promise<{
  post: BlogDetail
  comments: CommentNode[]
  isFavorited: boolean
}> {
  const res = await httpClient.get<{
    post: BlogDetail
    comments: CommentNode[]
    isFavorited: boolean
  }>(`/blogs/${encodeURIComponent(slug)}`, {
    params: { lang },
  })
  return res.data
}

export async function trackBlogView(
  slug: string
): Promise<{ viewCount: number; counted: boolean }> {
  const res = await httpClient.post<{ viewCount: number; counted: boolean }>(
    `/blogs/${encodeURIComponent(slug)}/view`
  )
  return res.data
}

export async function toggleBlogFavorite(
  slug: string
): Promise<{ favoriteCount: number; isFavorited: boolean }> {
  const res = await httpClient.post<{
    favoriteCount: number
    isFavorited: boolean
  }>(`/blogs/${encodeURIComponent(slug)}/favorite`)
  return res.data
}

export async function recordBlogShare(
  slug: string,
  channel: "twitter" | "facebook" | "linkedin" | "whatsapp" | "copy" | "other"
): Promise<{ shareCount: number; channel: string }> {
  const res = await httpClient.post<{ shareCount: number; channel: string }>(
    `/blogs/${encodeURIComponent(slug)}/share`,
    { channel }
  )
  return res.data
}

export async function submitBlogComment(
  slug: string,
  payload: {
    authorName: string
    authorEmail: string
    authorWebsite?: string
    body: string
    parentId?: string
    lang: Language
  }
): Promise<{ pending: boolean; id: string; message: string }> {
  const res = await httpClient.post<{
    pending: boolean
    id: string
    message: string
  }>(`/blogs/${encodeURIComponent(slug)}/comments`, payload)
  return res.data
}

export async function submitContactMessage(payload: {
  name: string
  email: string
  subject?: string
  body: string
  website?: string
}): Promise<{ ok: boolean }> {
  const res = await httpClient.post<{ ok: boolean }>("/contact", payload)
  return res.data
}

export async function subscribeNewsletter(payload: {
  email: string
  locale: Language
  website?: string
}): Promise<{ ok: boolean; message: string }> {
  const res = await httpClient.post<{ ok: boolean; message: string }>(
    "/newsletter/subscribe",
    payload
  )
  return res.data
}

export function getChatEndpoint(): string {
  const base = httpClient.defaults.baseURL ?? "https://api.dedypry.site"
  return `${base.replace(/\/$/, "")}/chat`
}
