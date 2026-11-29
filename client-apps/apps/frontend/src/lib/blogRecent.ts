const STORAGE_KEY = "dedypry-blog-recent"
const MAX_ENTRIES = 10

export interface RecentBlogEntry {
  slug: string
  title: string
  viewedAt: number
}

function readRaw(): RecentBlogEntry[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is RecentBlogEntry =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as RecentBlogEntry).slug === "string" &&
        typeof (item as RecentBlogEntry).title === "string"
    )
  } catch {
    return []
  }
}

export function pushRecentBlog(slug: string, title: string): void {
  if (typeof window === "undefined") return
  const now = Date.now()
  const next = [
    { slug, title, viewedAt: now },
    ...readRaw().filter((e) => e.slug !== slug),
  ].slice(0, MAX_ENTRIES)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore quota / private mode
  }
}

export function getRecentBlogs(excludeSlug?: string): RecentBlogEntry[] {
  const list = readRaw()
  if (!excludeSlug) return list
  return list.filter((e) => e.slug !== excludeSlug)
}