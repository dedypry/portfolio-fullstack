import type { AdminBlogCategory } from "@repo/libs"

export interface FlatBlogCategoryRow {
  category: AdminBlogCategory
  depth: number
  label: string
}

export function flattenBlogCategories(
  categories: AdminBlogCategory[]
): FlatBlogCategoryRow[] {
  const byParent = new Map<string | null, AdminBlogCategory[]>()

  for (const category of categories) {
    const key = category.parentId
    if (!byParent.has(key)) byParent.set(key, [])
    byParent.get(key)!.push(category)
  }

  for (const list of byParent.values()) {
    list.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "en"))
  }

  const rows: FlatBlogCategoryRow[] = []

  const walk = (parentId: string | null, depth: number) => {
    for (const category of byParent.get(parentId) ?? []) {
      const prefix = depth > 0 ? `${"— ".repeat(depth)}` : ""
      rows.push({
        category,
        depth,
        label: `${prefix}${category.name}`,
      })
      walk(category.id, depth + 1)
    }
  }

  walk(null, 0)
  return rows
}

export function parentCategoryName(
  categories: AdminBlogCategory[],
  parentId: string | null
): string {
  if (!parentId) return "—"
  return categories.find((c) => c.id === parentId)?.name ?? "—"
}
