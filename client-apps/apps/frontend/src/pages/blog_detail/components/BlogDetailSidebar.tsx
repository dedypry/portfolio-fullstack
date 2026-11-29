import { For, Show, createMemo, type ParentProps } from "solid-js"
import { Link, type BlogListItem, type PublicBlogCategory } from "@repo/libs"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import { blogListUrl } from "../../../lib/blogFilters.ts"
import type { RecentBlogEntry } from "../../../lib/blogRecent.ts"

interface BlogDetailSidebarProps {
  currentSlug: string
  activeCategorySlug?: string | null
  tags: string[]
  categories: PublicBlogCategory[]
  related: BlogListItem[]
  trending: BlogListItem[]
  recent: RecentBlogEntry[]
}

function buildChildrenMap(categories: PublicBlogCategory[]) {
  const map = new Map<string | null, PublicBlogCategory[]>()
  for (const cat of categories) {
    const key = cat.parentId
    const bucket = map.get(key) ?? []
    bucket.push(cat)
    map.set(key, bucket)
  }
  for (const [, list] of map) {
    list.sort((a, b) => a.name.localeCompare(b.name))
  }
  return map
}

function SidebarSection(props: ParentProps<{ title: string }>) {
  return (
    <section class="glass rounded-2xl border-white/10 p-4 sm:p-5">
      <h2 class="text-xs font-semibold tracking-[0.2em] text-white/45 uppercase">
        {props.title}
      </h2>
      <div class="mt-3">{props.children}</div>
    </section>
  )
}

function PostLinkList(props: { posts: BlogListItem[] }) {
  const { locale, dict } = useFrontendI18n()

  const formatDate = (iso: string | null) => {
    if (!iso) return ""
    return new Intl.DateTimeFormat(locale() === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "short",
    }).format(new Date(iso))
  }

  return (
    <ul class="space-y-3">
      <For each={props.posts}>
        {(post) => (
          <li>
            <Link
              href={`/blog/${post.slug}`}
              class="group block rounded-xl border border-transparent px-2 py-1.5 transition hover:border-white/10 hover:bg-white/[0.04]"
            >
              <Show when={post.categoryName}>
                <span class="text-accent-soft text-[10px] font-medium tracking-wide uppercase">
                  {post.categoryName}
                </span>
              </Show>
              <p class="group-hover:text-accent-soft line-clamp-2 text-sm font-medium text-white transition">
                {post.title}
              </p>
              <p class="mt-0.5 text-[11px] text-white/45">
                <Show when={post.publishedAt}>
                  <time datetime={post.publishedAt ?? undefined}>
                    {formatDate(post.publishedAt)}
                  </time>
                </Show>
                <Show when={post.readingTime}>
                  <>
                    <Show when={post.publishedAt}>
                      <span> · </span>
                    </Show>
                    <span>
                      {post.readingTime} {dict().blog.minRead}
                    </span>
                  </>
                </Show>
              </p>
            </Link>
          </li>
        )}
      </For>
    </ul>
  )
}

function CategoryTreeItem(props: {
  category: PublicBlogCategory
  depth: number
  activeCategorySlug?: string | null
  childrenMap: Map<string | null, PublicBlogCategory[]>
}) {
  const children = () => props.childrenMap.get(props.category.id) ?? []
  const isActive = () => props.activeCategorySlug === props.category.slug

  return (
    <li>
      <Link
        href={blogListUrl({ category: props.category.slug })}
        class={[
          "block rounded-lg px-2 py-1 text-sm transition",
          isActive()
            ? "text-accent-soft bg-white/[0.06] font-medium"
            : "text-white/70 hover:bg-white/[0.04] hover:text-white",
        ]}
        style={{ "padding-left": `${8 + props.depth * 12}px` }}
      >
        {props.category.name}
      </Link>
      <Show when={children().length > 0}>
        <ul class="mt-0.5 space-y-0.5">
          <For each={children()}>
            {(child) => (
              <CategoryTreeItem
                category={child}
                depth={props.depth + 1}
                activeCategorySlug={props.activeCategorySlug}
                childrenMap={props.childrenMap}
              />
            )}
          </For>
        </ul>
      </Show>
    </li>
  )
}

export function BlogDetailSidebar(props: BlogDetailSidebarProps) {
  const { dict } = useFrontendI18n()

  const childrenMap = createMemo(() => buildChildrenMap(props.categories))
  const rootCategories = createMemo(
    () => childrenMap().get(null) ?? []
  )

  return (
    <aside class="space-y-5 lg:max-h-[calc(100vh-7.5rem)] lg:overflow-y-auto lg:overflow-x-hidden lg:pr-1">
      <Show when={props.categories.length > 0}>
        <SidebarSection title={dict().blog.sidebarCategories}>
          <ul class="space-y-0.5">
            <li>
              <Link
                href="/blog"
                class={[
                  "block rounded-lg px-2 py-1 text-sm transition",
                  !props.activeCategorySlug
                    ? "text-accent-soft bg-white/[0.06] font-medium"
                    : "text-white/70 hover:bg-white/[0.04] hover:text-white",
                ]}
              >
                {dict().blog.sidebarAllCategories}
              </Link>
            </li>
            <For each={rootCategories()}>
              {(cat) => (
                <CategoryTreeItem
                  category={cat}
                  depth={0}
                  activeCategorySlug={props.activeCategorySlug}
                  childrenMap={childrenMap()}
                />
              )}
            </For>
          </ul>
        </SidebarSection>
      </Show>

      <Show when={props.tags.length > 0}>
        <SidebarSection title={dict().blog.sidebarTags}>
          <ul class="flex flex-wrap gap-1.5">
            <For each={props.tags}>
              {(tag) => (
                <li>
                  <Link
                    href={blogListUrl({ tag })}
                    class="chip hover:border-white/25 hover:text-white"
                  >
                    {tag}
                  </Link>
                </li>
              )}
            </For>
          </ul>
        </SidebarSection>
      </Show>

      <Show when={props.recent.length > 0}>
        <SidebarSection title={dict().blog.sidebarRecentlyViewed}>
          <ul class="space-y-2">
            <For each={props.recent}>
              {(entry) => (
                <li>
                  <Link
                    href={`/blog/${entry.slug}`}
                    class="group block rounded-xl border border-transparent px-2 py-1.5 transition hover:border-white/10 hover:bg-white/[0.04]"
                  >
                    <p class="group-hover:text-accent-soft line-clamp-2 text-sm font-medium text-white transition">
                      {entry.title}
                    </p>
                  </Link>
                </li>
              )}
            </For>
          </ul>
        </SidebarSection>
      </Show>

      <Show when={props.related.length > 0}>
        <SidebarSection title={dict().blog.sidebarSuggested}>
          <PostLinkList posts={props.related} />
        </SidebarSection>
      </Show>

      <Show when={props.trending.length > 0}>
        <SidebarSection title={dict().blog.sidebarTrending}>
          <PostLinkList posts={props.trending} />
        </SidebarSection>
      </Show>
    </aside>
  )
}