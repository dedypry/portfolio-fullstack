import { For, Show, createEffect, createMemo, createSignal } from "solid-js"
import {
  Link,
  resolveAssetUrl,
  useRouter,
  type BlogListItem,
  type PortfolioResponse,
  type PublicBlogCategory,
} from "@repo/libs"
import { Footer } from "../../components/Footer.tsx"
import {
  EyeIcon,
  HeartIcon,
  MessageSquareIcon,
  ShareIcon,
} from "../../components/Icons.tsx"
import { Navigation } from "../../components/Navigation.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"
import { blogListUrl } from "../../lib/blogFilters.ts"
import {
  fetchBlogCategories,
  fetchBlogListPage,
  fetchBlogTags,
} from "../../lib/api.ts"
import { Pagination } from "@repo/ui"
import { BlogIndexFilters } from "./components/BlogIndexFilters.tsx"
import { MetaSEO } from "../../components/MetaSEO.tsx"

interface BlogIndexPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

const BLOG_PAGE_SIZE = 12

export function BlogIndexPage(props: BlogIndexPageProps) {
  const { locale, dict } = useFrontendI18n()
  const router = useRouter()
  const [posts, setPosts] = createSignal<BlogListItem[]>([])
  const [categories, setCategories] = createSignal<PublicBlogCategory[]>([])
  const [tagOptions, setTagOptions] = createSignal<string[]>([])
  const [loading, setLoading] = createSignal(true)
  const [total, setTotal] = createSignal(0)
  const [totalPages, setTotalPages] = createSignal(1)
  const [listPage, setListPage] = createSignal(1)

  const categorySlug = createMemo(
    () => router.searchParams().get("category") ?? ""
  )

  const tagFilter = createMemo(() => router.searchParams().get("tag") ?? "")
  const titleQuery = createMemo(() => router.searchParams().get("q") ?? "")

  const listQuery = createMemo(() => ({
    category: categorySlug() || undefined,
    tag: tagFilter() || undefined,
    q: titleQuery() || undefined,
  }))

  const page = createMemo(() => {
    const raw = Number(router.searchParams().get("page") ?? "1")
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 1
  })

  const goToPage = (next: number) => {
    const safe = Math.min(Math.max(1, next), Math.max(1, totalPages()))
    router.navigate(
      blogListUrl({
        ...listQuery(),
        page: safe > 1 ? safe : undefined,
      }),
      { replace: true, scroll: false }
    )
    requestAnimationFrame(() => {
      document.getElementById("blog-posts")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    })
  }

  createEffect(
    () => locale(),
    () => {
      let cancelled = false
      void Promise.all([fetchBlogCategories(), fetchBlogTags()])
        .then(([cats, tags]) => {
          if (!cancelled) {
            setCategories(cats)
            setTagOptions(tags)
          }
        })
        .catch(() => {
          if (!cancelled) {
            setCategories([])
            setTagOptions([])
          }
        })
      return () => {
        cancelled = true
      }
    }
  )

  createEffect(
    () =>
      [locale(), page(), listQuery().category, listQuery().tag, listQuery().q] as const,
    ([lang, p, category, tag, q]) => {
      let cancelled = false
      setLoading(true)
      void fetchBlogListPage({
        lang,
        page: p,
        pageSize: BLOG_PAGE_SIZE,
        category,
        tag,
        q,
      })
        .then((res) => {
          if (cancelled) return
          setPosts(res.posts)
          setTotal(res.total)
          setTotalPages(res.totalPages)
          setListPage(res.page)
          if (res.page !== p && res.page > 1) {
            router.navigate(
              blogListUrl({
                category,
                tag,
                q,
                page: res.page > 1 ? res.page : undefined,
              }),
              { replace: true, scroll: false }
            )
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPosts([])
            setTotal(0)
            setTotalPages(1)
            setListPage(1)
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
      return () => {
        cancelled = true
      }
    }
  )

  const formatDate = (iso: string | null) => {
    if (!iso) return ""
    return new Intl.DateTimeFormat(locale() === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso))
  }

  return (
    <div class="relative min-h-screen">
      <MetaSEO
        title={
          listQuery().category
            ? `Kategori: ${listQuery().category} · Blog Teknologi`
            : listQuery().tag
              ? `Tag: #${listQuery().tag} · Blog Teknologi`
              : "Blog & Wawasan Teknologi"
        }
        description="Edukasi dan riset teknologi terkini: arsitektur terdistribusi, Bun, TypeScript, Agentic AI, MCP Protocol, database performance tuning, dan software engineering."
      />
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <main class="container-x pt-32 pb-6 sm:pt-36 sm:pb-8">
        <header class="max-w-3xl">
          <span class="text-accent-soft font-mono text-xs tracking-[0.22em] uppercase">
            {dict().blog.eyebrow}
          </span>
          <h1 class="font-display mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            {dict().blog.title}
          </h1>
          <p class="mt-4 text-lg text-white/70">{dict().blog.description}</p>
        </header>

        <BlogIndexFilters
          tags={tagOptions()}
          categories={categories()}
          resultCount={total()}
        />

        <Show
          when={!loading()}
          fallback={
            <div class="mt-12 grid gap-6 md:grid-cols-2">
              <div class="glass h-72 animate-pulse rounded-3xl" />
              <div class="glass h-72 animate-pulse rounded-3xl" />
            </div>
          }
        >
          <Show
            when={posts().length > 0}
            fallback={
              <div class="mt-12 rounded-3xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-20 text-center text-sm text-white/50">
                {total() > 0 || categorySlug() || tagFilter() || titleQuery()
                  ? dict().blog.noResultsFiltered
                  : dict().blog.empty}
              </div>
            }
          >
            <ul
              id="blog-posts"
              class="mt-12 grid scroll-mt-32 gap-6 md:grid-cols-2"
            >
              <For each={posts()}>
                {(post) => (
                  <li>
                    <Link
                      href={`/blog/${post.slug}`}
                      class="glass group block h-full overflow-hidden rounded-3xl transition hover:-translate-y-1 hover:border-white/25"
                    >
                      <Show when={post.coverImage}>
                        {(img) => (
                          <div class="relative aspect-[16/9] w-full overflow-hidden border-b border-white/10">
                            <img
                              src={resolveAssetUrl(img())}
                              alt={post.title}
                              class="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                            />
                          </div>
                        )}
                      </Show>
                      <div class="p-6">
                        <div class="flex flex-wrap items-center gap-2 text-xs tracking-[0.18em] text-white/50 uppercase">
                          <Show when={post.publishedAt}>
                            <time datetime={post.publishedAt ?? undefined}>
                              {formatDate(post.publishedAt)}
                            </time>
                          </Show>
                          <Show when={post.readingTime}>
                            <>
                              <span>·</span>
                              <span>
                                {post.readingTime} {dict().blog.minRead}
                              </span>
                            </>
                          </Show>
                        </div>
                        <h2 class="font-display group-hover:text-accent-soft mt-3 text-xl font-semibold text-white transition">
                          {post.title}
                        </h2>
                        <p class="mt-2 text-sm leading-relaxed text-white/65">
                          {post.excerpt}
                        </p>
                        <Show when={post.tags.length > 0}>
                          <div class="mt-4 flex flex-wrap gap-1.5">
                            <For each={post.tags}>
                              {(tag) => <span class="chip">{tag}</span>}
                            </For>
                          </div>
                        </Show>
                        <div class="mt-4 flex flex-wrap items-center gap-4 border-t border-white/5 pt-3 text-xs text-white/55">
                          <span class="inline-flex items-center gap-1.5">
                            <EyeIcon size={13} />
                            {post.viewCount}
                          </span>
                          <span class="inline-flex items-center gap-1.5">
                            <HeartIcon size={13} />
                            {post.favoriteCount}
                          </span>
                          <span class="inline-flex items-center gap-1.5">
                            <ShareIcon size={13} />
                            {post.shareCount}
                          </span>
                          <span class="inline-flex items-center gap-1.5">
                            <MessageSquareIcon size={13} />
                            {post.commentCount}
                          </span>
                        </div>
                      </div>
                    </Link>
                  </li>
                )}
              </For>
            </ul>

            <div class="glass mt-10 flex flex-col items-center gap-3 rounded-2xl border-white/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p class="text-center text-xs text-white/50 sm:text-left">
                {dict().blog.paginationMeta
                  .replace("{page}", String(listPage()))
                  .replace("{totalPages}", String(Math.max(1, totalPages())))
                  .replace("{count}", String(total()))}
              </p>
              <Pagination
                class="justify-center sm:justify-end [&_button]:text-white/75 [&_button]:hover:bg-white/[0.06] [&_button]:hover:text-white [&_button[aria-current=page]]:border-white/20 [&_button[aria-current=page]]:bg-white/10 [&_button[aria-current=page]]:text-white"
                page={listPage()}
                pageCount={totalPages()}
                onPageChange={goToPage}
                previousLabel={dict().blog.paginationPrev}
                nextLabel={dict().blog.paginationNext}
                ariaLabel={dict().blog.paginationLabel}
              />
            </div>
          </Show>
        </Show>
      </main>

      <Footer profile={props.portfolio?.profile ?? null} tightTop />
    </div>
  )
}