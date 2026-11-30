import { For, Show, createEffect, createMemo, createSignal } from "solid-js"
import * as v from "valibot"
import {
  Link,
  createForm,
  resolveAssetUrl,
  reset,
  valiForm,
  type BlogDetail,
  type BlogListItem,
  type CommentNode,
  type PortfolioResponse,
  type PublicBlogCategory,
  type SubmitHandler,
} from "@repo/libs"
import {
  Alert,
  AlertDescription,
  Button,
  Card,
  CardContent,
  TextArea,
  TextInput,
  notify,
} from "@repo/ui"
import { Footer } from "../../components/Footer.tsx"
import { MetaSEO } from "../../components/MetaSEO.tsx"
import {
  ArrowLeftIcon,
  CheckIcon,
  EyeIcon,
  HeartIcon,
  MessageSquareIcon,
  ShareIcon,
} from "../../components/Icons.tsx"
import { Navigation } from "../../components/Navigation.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"
import {
  fetchBlogCategories,
  fetchBlogDetail,
  fetchRelatedBlogs,
  fetchTrendingBlogs,
  recordBlogShare,
  submitBlogComment,
  toggleBlogFavorite,
  trackBlogView,
} from "../../lib/api.ts"
import { blogListUrl } from "../../lib/blogFilters.ts"
import { getRecentBlogs, pushRecentBlog } from "../../lib/blogRecent.ts"
import { BlogDetailSidebar } from "./components/BlogDetailSidebar.tsx"
import { CommentBranch } from "./components/CommentBranch.tsx"

interface BlogDetailPageProps {
  slug: string
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

const CommentSchema = v.object({
  authorName: v.pipe(v.string(), v.trim(), v.nonEmpty("Name is required")),
  authorEmail: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Email is required"),
    v.email("Invalid email address")
  ),
  authorWebsite: v.pipe(
    v.string(),
    v.trim(),
    v.check(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      "Website must start with http:// or https://"
    )
  ),
  body: v.pipe(v.string(), v.trim(), v.nonEmpty("Comment is required")),
})

type CommentFormValues = v.InferInput<typeof CommentSchema>

// Commenter persistence key
const COMMENTER_KEY = "dedypry:commenter"

function loadSavedCommenter() {
  if (typeof window === "undefined") {
    return { authorName: "", authorEmail: "", authorWebsite: "" }
  }
  try {
    const raw = window.localStorage.getItem(COMMENTER_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>
      return {
        authorName: typeof parsed.authorName === "string" ? parsed.authorName : "",
        authorEmail: typeof parsed.authorEmail === "string" ? parsed.authorEmail : "",
        authorWebsite: typeof parsed.authorWebsite === "string" ? parsed.authorWebsite : "",
      }
    }
  } catch {
    // ignore
  }
  return { authorName: "", authorEmail: "", authorWebsite: "" }
}

function insertCommentNode(
  tree: CommentNode[],
  incoming: CommentNode
): CommentNode[] {
  const exists = (nodes: CommentNode[]): boolean =>
    nodes.some((n) => n.id === incoming.id || exists(n.replies))
  if (exists(tree)) return tree

  if (!incoming.parentId) {
    return [{ ...incoming, replies: [] }, ...tree]
  }

  const attach = (nodes: CommentNode[]): CommentNode[] =>
    nodes.map((node) =>
      node.id === incoming.parentId
        ? { ...node, replies: [...node.replies, { ...incoming, replies: [] }] }
        : { ...node, replies: attach(node.replies) }
    )

  return attach(tree)
}

export function BlogDetailPage(props: BlogDetailPageProps) {
  const { locale, dict } = useFrontendI18n()
  const [post, setPost] = createSignal<BlogDetail | null>(null)
  const [comments, setComments] = createSignal<CommentNode[]>([])
  const [isFavorited, setIsFavorited] = createSignal(false)
  const [loading, setLoading] = createSignal(true)
  const [notFound, setNotFound] = createSignal(false)
  const [copied, setCopied] = createSignal(false)
  const [categories, setCategories] = createSignal<PublicBlogCategory[]>([])
  const [related, setRelated] = createSignal<BlogListItem[]>([])
  const [trending, setTrending] = createSignal<BlogListItem[]>([])
  const [recentVersion, setRecentVersion] = createSignal(0)

  const recentPosts = createMemo(() => {
    recentVersion()
    return getRecentBlogs(props.slug)
  })

  // Comment form state
  const [replyTo, setReplyTo] = createSignal<CommentNode | null>(null)
  const [commentNotice, setCommentNotice] = createSignal<string | null>(null)
  const [commentError, setCommentError] = createSignal<string | null>(null)

  const [commentForm, { Form, Field }] = createForm<CommentFormValues>({
    initialValues: {
      ...loadSavedCommenter(),
      body: "",
    },
    validate: valiForm(CommentSchema),
  })

  let lastTrackedSlug = ""

  createEffect(
    () => [props.slug, locale()] as const,
    ([slug, lang]) => {
      let cancelled = false
      setLoading(true)
      setNotFound(false)

      fetchBlogDetail(slug, lang)
        .then((res) => {
          if (cancelled) return
          setPost(res.post)
          setComments(res.comments)
          setIsFavorited(res.isFavorited)
          pushRecentBlog(slug, res.post.title)
          setRecentVersion((v) => v + 1)

          if (lastTrackedSlug !== slug) {
            lastTrackedSlug = slug
            void trackBlogView(slug)
              .then((viewRes) => {
                if (cancelled) return
                setPost((prev) =>
                  prev ? { ...prev, viewCount: viewRes.viewCount } : prev
                )
              })
              .catch(() => {})
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPost(null)
            setNotFound(true)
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

  createEffect(
    () => [props.slug, locale()] as const,
    ([slug, lang]) => {
      let cancelled = false
      void Promise.all([
        fetchBlogCategories(),
        fetchTrendingBlogs(lang, { limit: 5, excludeSlug: slug }),
        fetchRelatedBlogs(slug, lang, 5),
      ])
        .then(([cats, trend, rel]) => {
          if (cancelled) return
          setCategories(cats)
          setTrending(trend)
          setRelated(rel)
        })
        .catch(() => {
          if (cancelled) return
          setCategories([])
          setTrending([])
          setRelated([])
        })
      return () => {
        cancelled = true
      }
    }
  )

  // Native Elysia WebSocket real-time comments subscription
  createEffect(
    () => props.slug,
    (slug) => {
      if (!slug || typeof window === "undefined") return

      let wsBase = "https://api.dedypry.site"
      if (import.meta.env.VITE_API_BASE_URL) {
        wsBase = import.meta.env.VITE_API_BASE_URL
      }
      let wsUrl = ""
      try {
        const parsed = new URL(wsBase, window.location.href)
        const protocol = parsed.protocol === "https:" ? "wss:" : "ws:"
        wsUrl = `${protocol}//${parsed.host}/ws/comments?slug=${encodeURIComponent(slug)}`
      } catch {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
        wsUrl = `${protocol}//${window.location.host}/ws/comments?slug=${encodeURIComponent(slug)}`
      }

      let ws: WebSocket | null = null
      let reconnectTimer: ReturnType<typeof setTimeout> | null = null
      let isDisposed = false

      function connect() {
        if (isDisposed) return
        try {
          ws = new WebSocket(wsUrl)
        } catch (err) {
          console.warn("[Elysia WS] Connection failed:", err)
          return
        }

        ws.onopen = () => {
          console.log(`[Elysia WS] Connected to comment stream for blog: ${slug}`)
        }

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data) as {
              type: string
              payload: CommentNode | { reason?: string }
            }
            if (data.type === "comment:new") {
              const payload = data.payload as CommentNode
              setComments((prev) => insertCommentNode(prev, payload))
              setPost((prev) =>
                prev ? { ...prev, commentCount: prev.commentCount + 1 } : prev
              )
              setCommentNotice(null)
            } else if (data.type === "comment:rejected") {
              const payload = data.payload as { reason?: string }
              setCommentNotice(null)
              setCommentError(
                payload.reason ?? "Your comment did not pass moderation."
              )
            }
          } catch {
            // ignore malformed message
          }
        }

        ws.onclose = () => {
          if (!isDisposed) {
            reconnectTimer = setTimeout(connect, 3000)
          }
        }
      }

      connect()

      return () => {
        isDisposed = true
        if (reconnectTimer) clearTimeout(reconnectTimer)
        if (ws) {
          ws.onclose = null
          ws.close()
        }
      }
    }
  )

  const handleToggleFavorite = async () => {
    const current = post()
    if (!current) return
    try {
      const res = await toggleBlogFavorite(current.slug)
      setIsFavorited(res.isFavorited)
      setPost((prev) =>
        prev ? { ...prev, favoriteCount: res.favoriteCount } : prev
      )
    } catch {
      // ignore
    }
  }

  const handleShare = async (
    channel: "twitter" | "linkedin" | "whatsapp" | "copy"
  ) => {
    const current = post()
    if (!current) return
    const url = window.location.href

    if (channel === "copy") {
      await navigator.clipboard?.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } else if (channel === "twitter") {
      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(current.title)}&url=${encodeURIComponent(url)}`,
        "_blank",
        "noopener,noreferrer"
      )
    } else if (channel === "linkedin") {
      window.open(
        `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
        "_blank",
        "noopener,noreferrer"
      )
    } else if (channel === "whatsapp") {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(`${current.title} ${url}`)}`,
        "_blank",
        "noopener,noreferrer"
      )
    }

    try {
      const res = await recordBlogShare(current.slug, channel)
      setPost((prev) => (prev ? { ...prev, shareCount: res.shareCount } : prev))
    } catch {
      // ignore
    }
  }

  const handleCommentSubmit: SubmitHandler<CommentFormValues> = async (
    values
  ) => {
    const current = post()
    if (!current) return

    setCommentError(null)
    setCommentNotice(null)

    try {
      const res = await submitBlogComment(current.slug, {
        authorName: values.authorName.trim(),
        authorEmail: values.authorEmail.trim(),
        authorWebsite: values.authorWebsite.trim() || undefined,
        body: values.body.trim(),
        parentId: replyTo()?.id,
        lang: locale(),
      })
      setCommentNotice(res.message)
      notify(res.message)

      const savedCommenter = {
        authorName: values.authorName.trim(),
        authorEmail: values.authorEmail.trim(),
        authorWebsite: values.authorWebsite.trim(),
      }

      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            COMMENTER_KEY,
            JSON.stringify(savedCommenter)
          )
        } catch {
          // ignore
        }
      }

      reset(commentForm, {
        ...savedCommenter,
        body: "",
      })
      setReplyTo(null)
    } catch (err) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? "Failed to submit comment."
      setCommentError(msg)
    }
  }

  const formatDate = (iso: string | null) => {
    if (!iso) return ""
    return new Intl.DateTimeFormat(locale() === "id" ? "id-ID" : "en-US", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date(iso))
  }

  return (
    <div class="relative min-h-screen">
      <Show when={post()}>
        {(article) => (
          <MetaSEO
            title={article().title}
            description={article().excerpt}
            image={resolveAssetUrl(article().coverImage)}
            type="article"
            publishedAt={article().publishedAt ?? undefined}
            author={article().authorName ?? "Dedy Priyatna"}
          />
        )}
      </Show>
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <main class="container-x pt-32 pb-24 sm:pt-36">
        <Link
          href="/blog"
          class="group mb-8 inline-flex items-center gap-2 text-sm text-white/60 transition hover:text-white"
        >
          <ArrowLeftIcon
            size={14}
            class="transition group-hover:-translate-x-0.5"
          />
          {dict().blog.backToBlog}
        </Link>

        <div class="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div class="min-w-0 lg:col-span-8">
            <Show when={loading()}>
              <div class="glass h-96 animate-pulse rounded-3xl" />
            </Show>

            <Show when={!loading() && notFound()}>
              <div class="glass rounded-3xl p-10 text-center">
                <h1 class="font-display text-2xl font-bold text-white">404</h1>
                <p class="mt-2 text-sm text-white/65">Article not found.</p>
              </div>
            </Show>

            <Show when={!loading() && post()}>
              {(article) => (
                <article>
                <header>
                  <div class="flex flex-wrap items-center gap-2 text-xs tracking-[0.18em] text-white/50 uppercase">
                    <Show when={article().categoryName && article().categorySlug}>
                      <Link
                        href={blogListUrl({
                          category: article().categorySlug!,
                        })}
                        class="text-accent-soft hover:text-accent-soft/80 transition"
                      >
                        {article().categoryName}
                      </Link>
                      <span>·</span>
                    </Show>
                    <Show when={article().publishedAt}>
                      <time datetime={article().publishedAt ?? undefined}>
                        {formatDate(article().publishedAt)}
                      </time>
                    </Show>
                    <Show when={article().readingTime}>
                      <>
                        <span>·</span>
                        <span>
                          {article().readingTime} {dict().blog.minRead}
                        </span>
                      </>
                    </Show>
                  </div>

                  <h1 class="font-display mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
                    {article().title}
                  </h1>

                  <Show when={article().excerpt}>
                    <p class="mt-4 text-lg text-white/70">
                      {article().excerpt}
                    </p>
                  </Show>

                  <Show when={article().tags.length > 0}>
                    <div class="mt-5 flex flex-wrap gap-1.5">
                      <For each={article().tags}>
                        {(tag) => (
                          <Link
                            href={blogListUrl({ tag })}
                            class="chip hover:border-white/25"
                          >
                            {tag}
                          </Link>
                        )}
                      </For>
                    </div>
                  </Show>

                  <div class="mt-6 flex flex-wrap items-center gap-5 text-xs text-white/60">
                    <span class="inline-flex items-center gap-1.5">
                      <EyeIcon size={14} />
                      {article().viewCount} {dict().blog.views}
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                      <HeartIcon size={14} filled={isFavorited()} />
                      {article().favoriteCount} {dict().blog.likes}
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                      <ShareIcon size={14} />
                      {article().shareCount} {dict().blog.shares}
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                      <MessageSquareIcon size={14} />
                      {article().commentCount} {dict().blog.comments}
                    </span>
                  </div>
                </header>

                <Show when={article().coverImage}>
                  {(img) => (
                    <div class="relative mt-10 aspect-[16/9] overflow-hidden rounded-3xl border border-white/10">
                      <img
                        src={resolveAssetUrl(img())}
                        alt={article().title}
                        class="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </Show>

                <div class="blog-prose mt-12" innerHTML={article().content} />

                <div class="glass mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-4 sm:p-5">
                  <button
                    type="button"
                    onClick={() => void handleToggleFavorite()}
                    class={[
                      "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition",
                      isFavorited()
                        ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                        : "border-white/15 bg-white/[0.04] text-white/80 hover:border-white/30",
                    ]}
                  >
                    <HeartIcon size={14} filled={isFavorited()} />
                    {isFavorited()
                      ? dict().blog.likedAction
                      : dict().blog.likeAction}{" "}
                    ({article().favoriteCount})
                  </button>

                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs text-white/45">
                      {dict().blog.share}:
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleShare("twitter")}
                      class="chip hover:border-white/25"
                    >
                      X / Twitter
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShare("linkedin")}
                      class="chip hover:border-white/25"
                    >
                      LinkedIn
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShare("whatsapp")}
                      class="chip hover:border-white/25"
                    >
                      WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShare("copy")}
                      class="chip hover:border-white/25"
                    >
                      <Show when={copied()}>
                        <CheckIcon size={12} />
                      </Show>
                      {copied() ? dict().blog.copied : dict().blog.copyLink}
                    </button>
                  </div>
                </div>

                <Show when={article().authorName}>
                  {(author) => (
                    <footer class="mt-10 border-t border-white/10 pt-6 text-sm text-white/55">
                      {dict().blog.writtenBy}{" "}
                      <span class="font-medium text-white">{author()}</span>.
                    </footer>
                  )}
                </Show>

                <section class="mt-14 border-t border-white/10 pt-10">
                  <h2 class="font-display text-2xl font-bold text-white">
                    {dict().blog.discussion} ({article().commentCount})
                  </h2>

                  <Card class="glass mt-6 rounded-3xl border-white/10 bg-white/[0.04] p-2 ring-white/10">
                    <CardContent class="space-y-4 p-4 sm:p-6">
                      <Form onSubmit={handleCommentSubmit} class="space-y-4">
                        <div class="flex items-center justify-between gap-2">
                          <h3 class="text-sm font-semibold text-white">
                            <Show
                              when={replyTo()}
                              fallback={dict().blog.leaveComment}
                            >
                              {(target) => (
                                <span>
                                  {dict().blog.replyTo}{" "}
                                  <span class="text-accent-soft">
                                    {target().authorName}
                                  </span>
                                </span>
                              )}
                            </Show>
                          </h3>
                          <Show when={replyTo()}>
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              class="text-white/55 hover:text-white"
                              onClick={() => setReplyTo(null)}
                            >
                              {dict().blog.cancelReply}
                            </Button>
                          </Show>
                        </div>

                        <div class="grid gap-3 sm:grid-cols-3">
                          <Field name="authorName">
                            {(field, fieldProps) => (
                              <TextInput
                                {...fieldProps}
                                required
                                value={field.value}
                                isInvalid={Boolean(field.error)}
                                errorMessage={field.error}
                                placeholder={dict().blog.namePlaceholder}
                                inputClass="bg-white/[0.04] border-white/10 focus:border-accent"
                              />
                            )}
                          </Field>
                          <Field name="authorEmail">
                            {(field, fieldProps) => (
                              <TextInput
                                {...fieldProps}
                                type="email"
                                required
                                value={field.value}
                                isInvalid={Boolean(field.error)}
                                errorMessage={field.error}
                                placeholder={dict().blog.emailPlaceholder}
                                inputClass="bg-white/[0.04] border-white/10 focus:border-accent"
                              />
                            )}
                          </Field>
                          <Field name="authorWebsite">
                            {(field, fieldProps) => (
                              <TextInput
                                {...fieldProps}
                                type="url"
                                value={field.value}
                                isInvalid={Boolean(field.error)}
                                errorMessage={field.error}
                                placeholder={dict().blog.websitePlaceholder}
                                inputClass="bg-white/[0.04] border-white/10 focus:border-accent"
                              />
                            )}
                          </Field>
                        </div>

                        <Field name="body">
                          {(field, fieldProps) => (
                            <TextArea
                              {...fieldProps}
                              required
                              rows={4}
                              value={field.value}
                              isInvalid={Boolean(field.error)}
                              errorMessage={field.error}
                              placeholder={dict().blog.commentPlaceholder}
                              textareaClass="bg-white/[0.04] border-white/10 focus:border-accent"
                            />
                          )}
                        </Field>

                        <Show when={commentNotice()}>
                          {(msg) => (
                            <Alert variant="success">
                              <AlertDescription class="text-xs">
                                {msg()}
                              </AlertDescription>
                            </Alert>
                          )}
                        </Show>

                        <Show when={commentError()}>
                          {(err) => (
                            <Alert variant="destructive">
                              <AlertDescription class="text-xs">
                                {err()}
                              </AlertDescription>
                            </Alert>
                          )}
                        </Show>

                        <div class="flex justify-end">
                          <Button
                            type="submit"
                            variant="gradient"
                            disabled={commentForm.submitting}
                          >
                            {commentForm.submitting
                              ? dict().blog.posting
                              : dict().blog.postComment}
                          </Button>
                        </div>
                      </Form>
                    </CardContent>
                  </Card>

                  <div class="mt-8 space-y-4">
                    <Show
                      when={comments().length > 0}
                      fallback={
                        <p class="text-sm text-white/50">
                          {dict().blog.noComments}
                        </p>
                      }
                    >
                      <For each={comments()}>
                        {(node) => (
                          <CommentBranch
                            node={node}
                            depth={0}
                            onReply={(target) => setReplyTo(target)}
                            aiBadge={dict().blog.aiBadge}
                            locale={locale()}
                          />
                        )}
                      </For>
                    </Show>
                  </div>
                </section>
              </article>
            )}
            </Show>
          </div>

          <div class="lg:col-span-4">
            <div class="lg:sticky lg:top-28 lg:z-10">
            <Show
              when={!loading() && post()}
              fallback={
                <Show when={loading()}>
                  <div class="glass h-80 animate-pulse rounded-2xl" />
                </Show>
              }
            >
              {(article) => (
                <BlogDetailSidebar
                  currentSlug={article().slug}
                  activeCategorySlug={article().categorySlug}
                  tags={article().tags}
                  categories={categories()}
                  related={related()}
                  trending={trending()}
                  recent={recentPosts()}
                />
              )}
            </Show>
            </div>
          </div>
        </div>
      </main>

      <Footer profile={props.portfolio?.profile ?? null} />
    </div>
  )
}
