import { Show, createEffect, createMemo, createSignal, onCleanup } from "solid-js"
import {
  useRouter,
  type BlogListItem,
  type PublicBlogCategory,
} from "@repo/libs"
import { Button, SelectInput, TextInput } from "@repo/ui"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import {
  blogListUrl,
  buildCategorySelectOptions,
  collectTagOptions,
  hasBlogListFilters,
} from "../../../lib/blogFilters.ts"

interface BlogIndexFiltersProps {
  posts: BlogListItem[]
  categories: PublicBlogCategory[]
  resultCount: number
}

const SEARCH_DEBOUNCE_MS = 280

export function BlogIndexFilters(props: BlogIndexFiltersProps) {
  const { dict } = useFrontendI18n()
  const router = useRouter()

  const categorySlug = createMemo(
    () => router.searchParams().get("category") ?? ""
  )
  const tagFilter = createMemo(() => router.searchParams().get("tag") ?? "")
  const titleQuery = createMemo(() => router.searchParams().get("q") ?? "")

  const [searchDraft, setSearchDraft] = createSignal(titleQuery())

  createEffect(
    () => titleQuery(),
    (q) => {
      setSearchDraft(q)
    }
  )

  const categoryOptions = createMemo(() =>
    buildCategorySelectOptions(
      props.categories,
      dict().blog.allCategories
    )
  )

  const tagOptions = createMemo(() => {
    const tags = collectTagOptions(props.posts)
    return [
      { value: "", label: dict().blog.allTags },
      ...tags.map((tag) => ({ value: tag, label: tag })),
    ]
  })

  const filtersActive = createMemo(() =>
    hasBlogListFilters({
      categorySlug: categorySlug() || undefined,
      tag: tagFilter() || undefined,
      titleQuery: titleQuery() || undefined,
    })
  )

  const applyFilters = (patch: {
    category?: string
    tag?: string
    q?: string
  }) => {
    const next = {
      category: patch.category ?? categorySlug(),
      tag: patch.tag ?? tagFilter(),
      q: patch.q ?? titleQuery(),
    }
    router.navigate(
      blogListUrl({
        category: next.category || undefined,
        tag: next.tag || undefined,
        q: next.q || undefined,
      }),
      { replace: true, scroll: false }
    )
  }

  let searchTimer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => {
    if (searchTimer) clearTimeout(searchTimer)
  })

  const handleSearchInput = (value: string) => {
    setSearchDraft(value)
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      applyFilters({ q: value })
    }, SEARCH_DEBOUNCE_MS)
  }

  return (
    <div class="glass mt-10 rounded-2xl border-white/10 p-4 sm:p-5">
      <div class="grid gap-4 lg:grid-cols-12 lg:items-end">
        <div class="lg:col-span-5">
          <TextInput
            type="search"
            label={dict().blog.searchLabel}
            placeholder={dict().blog.searchPlaceholder}
            value={searchDraft()}
            onInput={(e) => handleSearchInput(e.currentTarget.value)}
            inputClass="bg-white/[0.04] border-white/10 focus:border-accent text-white placeholder:text-white/35"
          />
        </div>
        <div class="lg:col-span-3">
          <SelectInput
            label={dict().blog.filterByCategory}
            options={categoryOptions()}
            optionKey="value"
            optionTitle="label"
            value={categorySlug()}
            onValueChange={(value) => applyFilters({ category: value })}
            placeholder={dict().blog.allCategories}
            triggerClass="bg-white/[0.04] border-white/10 text-white"
          />
        </div>
        <div class="lg:col-span-3">
          <SelectInput
            label={dict().blog.filterByTag}
            options={tagOptions()}
            optionKey="value"
            optionTitle="label"
            value={tagFilter()}
            onValueChange={(value) => applyFilters({ tag: value })}
            placeholder={dict().blog.allTags}
            triggerClass="bg-white/[0.04] border-white/10 text-white"
          />
        </div>
        <Show when={filtersActive()}>
          <div class="flex lg:col-span-1 lg:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              class="h-10 w-full text-white/70 hover:text-white lg:w-auto"
              onClick={() => {
                setSearchDraft("")
                router.navigate("/blog", { replace: true, scroll: false })
              }}
            >
              {dict().blog.clearFilters}
            </Button>
          </div>
        </Show>
      </div>

      <Show when={filtersActive()}>
        <p class="mt-3 text-xs text-white/45">
          {dict().blog.resultsCount.replace(
            "{count}",
            String(props.resultCount)
          )}
        </p>
      </Show>
    </div>
  )
}