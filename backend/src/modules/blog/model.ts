import { z } from "zod"

export const blogTxSchema = z.object({
  title: z.string().min(1),
  excerpt: z.string().min(1),
  content: z.string().min(1),
})

export const blogSchema = z.object({
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "lowercase letters, digits, hyphens only"),
  categoryId: z.string().nullable().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  publishedAt: z.string().nullable(),
  coverImage: z.string(),
  tags: z.array(z.string()),
  translations: z.object({
    en: blogTxSchema,
    id: blogTxSchema,
  }),
})

export const blogCategorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/, "lowercase letters, digits, hyphens only")
    .optional(),
  parentId: z.string().nullable().optional(),
  order: z.number().int().min(0).optional(),
})

export type BlogCategoryInput = z.infer<typeof blogCategorySchema>

export interface AdminBlogCategory {
  id: string
  name: string
  slug: string
  parentId: string | null
  order: number
  createdAt: string
  updatedAt: string
}

export type BlogInput = z.infer<typeof blogSchema>

export const commentSubmitSchema = z.object({
  authorName: z.string().trim().min(1).max(60),
  authorEmail: z.string().trim().email().max(120),
  authorWebsite: z.preprocess(
    (val) => (typeof val === "string" && val.trim() === "" ? undefined : val),
    z.string().trim().url().max(200).optional()
  ),
  body: z.string().trim().min(1).max(2000),
  parentId: z.string().min(1).optional(),
  lang: z.enum(["en", "id"]).optional(),
})

export type CommentSubmitInput = z.infer<typeof commentSubmitSchema>

export const shareBodySchema = z
  .object({
    channel: z
      .enum(["twitter", "facebook", "linkedin", "whatsapp", "copy", "other"])
      .optional(),
  })
  .optional()

export const commentStatusUpdateSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "SPAM"]),
})

export const blogStatusUpdateSchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
})

export interface PublicBlogCategory {
  id: string
  slug: string
  name: string
  parentId: string | null
}

export interface BlogListItem {
  id: string
  slug: string
  categoryId: string | null
  categorySlug: string | null
  categoryName: string | null
  publishedAt: string | null
  readingTime: number | null
  coverImage: string | null
  tags: string[]
  title: string
  excerpt: string
  viewCount: number
  favoriteCount: number
  shareCount: number
  commentCount: number
}

export interface BlogDetail extends BlogListItem {
  content: string
  authorName: string | null
}

export interface CommentNode {
  id: string
  parentId: string | null
  authorName: string
  authorWebsite: string | null
  body: string
  createdAt: string
  isAiReply: boolean
  replies: CommentNode[]
}
