import { For, Show, createEffect, createSignal } from "solid-js"
import { Link, resolveAssetUrl, type BlogListItem, type PortfolioResponse } from "@repo/libs"
import { Footer } from "../../components/Footer.tsx"
import {
  EyeIcon,
  HeartIcon,
  MessageSquareIcon,
  ShareIcon,
} from "../../components/Icons.tsx"
import { Navigation } from "../../components/Navigation.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"
import { fetchBlogs } from "../../lib/api.ts"

interface BlogIndexPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

export function BlogIndexPage(props: BlogIndexPageProps) {
  const { locale, dict } = useFrontendI18n()
  const [posts, setPosts] = createSignal<BlogListItem[]>([])
  const [loading, setLoading] = createSignal(true)

  createEffect(
    () => locale(),
    (lang) => {
      let cancelled = false
      setLoading(true)
      fetchBlogs(lang)
        .then((res) => {
          if (!cancelled) setPosts(res)
        })
        .catch(() => {
          if (!cancelled) setPosts([])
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
    <div class="relative min-h-screen overflow-x-hidden">
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <main class="container-x pt-32 pb-24 sm:pt-36">
        <header class="max-w-3xl">
          <span class="font-mono text-xs tracking-[0.22em] text-accent-soft uppercase">
            {dict().blog.eyebrow}
          </span>
          <h1 class="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            {dict().blog.title}
          </h1>
          <p class="mt-4 text-lg text-white/70">{dict().blog.description}</p>
        </header>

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
                {dict().blog.empty}
              </div>
            }
          >
            <ul class="mt-12 grid gap-6 md:grid-cols-2">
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
                        <h2 class="mt-3 font-display text-xl font-semibold text-white transition group-hover:text-accent-soft">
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
          </Show>
        </Show>
      </main>

      <Footer name={props.portfolio?.profile.name} />
    </div>
  )
}
