import type { BlogListItem, PublicBlogCategory } from "@repo/libs"

export interface BlogListFilters {
  category?: string
  tag?: string
  q?: string
  page?: number
}

export function blogListQueryString(query?: BlogListFilters): string {
  const sp = new URLSearchParams()
  if (query?.category) sp.set("category", query.category)
  if (query?.tag) sp.set("tag", query.tag)
  const title = query?.q?.trim()
  if (title) sp.set("q", title)
  const page = query?.page
  if (page && page > 1) sp.set("page", String(page))
  const qs = sp.toString()
  return qs ? `?${qs}` : ""
}

export function blogListUrl(query?: BlogListFilters): string {
  return `/blog${blogListQueryString(query)}`
}

export function collectTagOptions(posts: BlogListItem[]): string[] {
  const tags = new Set<string>()
  for (const post of posts) {
    for (const tag of post.tags) {
      const trimmed = tag.trim()
      if (trimmed) tags.add(trimmed)
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
}

export function buildCategorySelectOptions(
  categories: PublicBlogCategory[],
  allLabel: string
): { value: string; label: string }[] {
  const childrenMap = new Map<string | null, PublicBlogCategory[]>()
  for (const cat of categories) {
    const key = cat.parentId
    const bucket = childrenMap.get(key) ?? []
    bucket.push(cat)
    childrenMap.set(key, bucket)
  }
  for (const [, list] of childrenMap) {
    list.sort((a, b) => a.name.localeCompare(b.name))
  }

  const options: { value: string; label: string }[] = [
    { value: "", label: allLabel },
  ]

  const walk = (parentId: string | null, depth: number) => {
    for (const cat of childrenMap.get(parentId) ?? []) {
      const prefix = depth > 0 ? `${"— ".repeat(depth)}` : ""
      options.push({ value: cat.slug, label: `${prefix}${cat.name}` })
      walk(cat.id, depth + 1)
    }
  }

  walk(null, 0)
  return options
}

export function postHasTag(post: BlogListItem, tag: string): boolean {
  const needle = tag.trim().toLowerCase()
  if (!needle) return true
  return post.tags.some((t) => t.trim().toLowerCase() === needle)
}

export function filterBlogPosts(
  posts: BlogListItem[],
  filters: { categorySlug?: string; tag?: string; titleQuery?: string }
): BlogListItem[] {
  let list = posts
  if (filters.categorySlug) {
    list = list.filter((p) => p.categorySlug === filters.categorySlug)
  }
  if (filters.tag) {
    list = list.filter((p) => postHasTag(p, filters.tag!))
  }
  const titleNeedle = filters.titleQuery?.trim().toLowerCase()
  if (titleNeedle) {
    list = list.filter((p) => p.title.toLowerCase().includes(titleNeedle))
  }
  return list
}

export function hasBlogListFilters(filters: {
  categorySlug?: string
  tag?: string
  titleQuery?: string
}): boolean {
  return Boolean(
    filters.categorySlug ||
      filters.tag ||
      filters.titleQuery?.trim()
  )
}