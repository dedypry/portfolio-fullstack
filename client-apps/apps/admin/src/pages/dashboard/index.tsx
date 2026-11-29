import { For, Show, createSignal, onSettled } from "solid-js"
import { Link, type AdminDashboardStats } from "@repo/libs"
import { Skeleton } from "@repo/ui"
import {
  ArrowRightIcon,
  BlogIcon,
  BriefcaseIcon,
  CommentIcon,
  GraduationIcon,
  InboxIcon,
  ProjectIcon,
  SkillsIcon,
  UserIcon,
} from "../../components/Icons.tsx"
import { useAuth } from "../../context/AuthContext.tsx"
import { fetchDashboard } from "../../lib/api.ts"

export function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = createSignal<AdminDashboardStats | null>(null)
  const [loading, setLoading] = createSignal(true)

  onSettled(() => {
    fetchDashboard()
      .then((res) => setStats(res.stats))
      .catch(() => {})
      .finally(() => setLoading(false))
  })

  const tiles = () => {
    const s = stats()
    if (!s) return []
    return [
      {
        label: "Inbox",
        value: s.unreadMessages,
        sublabel:
          s.unreadMessages > 0
            ? `${s.unreadMessages} unread · ${s.totalMessages} total`
            : s.totalMessages > 0
              ? `${s.totalMessages} total · inbox zero ✦`
              : "no messages yet",
        icon: InboxIcon,
        href: "/messages",
        color: "from-sky-500 to-indigo-500",
      },
      {
        label: "Blog posts",
        value: s.blogs,
        sublabel: `${s.publishedBlogs} published`,
        icon: BlogIcon,
        href: "/blogs",
        color: "from-indigo-500 to-fuchsia-500",
      },
      {
        label: "Comments",
        value: s.pendingComments,
        sublabel:
          s.pendingComments > 0
            ? `${s.pendingComments} pending review · ${s.approvedComments} live`
            : `${s.approvedComments} live · all caught up`,
        icon: CommentIcon,
        href: "/comments",
        color: "from-amber-500 to-rose-500",
      },
      {
        label: "Experiences",
        value: s.experiences,
        sublabel: "career timeline",
        icon: BriefcaseIcon,
        href: "/profile/experience",
        color: "from-emerald-500 to-teal-500",
      },
      {
        label: "Education",
        value: s.education,
        sublabel: "degrees & courses",
        icon: GraduationIcon,
        href: "/profile/education",
        color: "from-amber-500 to-orange-500",
      },
      {
        label: "Projects",
        value: s.projects,
        sublabel: "portfolio entries",
        icon: ProjectIcon,
        href: "/profile/projects",
        color: "from-rose-500 to-pink-500",
      },
      {
        label: "Skills",
        value: s.skills,
        sublabel: "across all groups",
        icon: SkillsIcon,
        href: "/profile/skills",
        color: "from-cyan-500 to-blue-500",
      },
      {
        label: "Profile",
        value: "Edit",
        sublabel: "hero, about, contact",
        icon: UserIcon,
        href: "/profile",
        color: "from-violet-500 to-purple-500",
      },
    ]
  }

  const firstName = () => user()?.name?.split(" ")[0] ?? "Admin"

  return (
    <>
      <section class="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-700 p-6 shadow-xl shadow-indigo-950/25 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          class="absolute -top-28 -right-16 h-80 w-80 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          class="absolute -top-16 -right-4 h-56 w-56 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          class="absolute right-24 bottom-0 h-48 w-48 rounded-full bg-fuchsia-300/20 blur-3xl"
        />
        <div class="relative flex flex-wrap items-end justify-between gap-6">
          <div class="max-w-2xl">
            <div class="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-50 backdrop-blur">
              <span class="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Admin
              workspace
            </div>
            <h1 class="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Welcome back, {firstName()}.
            </h1>
            <p class="mt-3 max-w-xl text-sm leading-6 text-indigo-100/80 sm:text-base">
              Your portfolio at a glance. Keep your work fresh and stay on top
              of conversations.
            </p>
          </div>
          <div class="relative rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur-sm">
            <p class="text-xs font-medium tracking-wider text-indigo-100/70 uppercase">
              Unread messages
            </p>
            <div class="mt-1 flex items-baseline gap-2">
              <Show
                when={!loading()}
                fallback={
                  <span class="h-9 w-12 animate-pulse rounded bg-white/20" />
                }
              >
                <span class="text-3xl font-semibold text-white">
                  {stats()?.unreadMessages ?? 0}
                </span>
              </Show>
              <span class="text-xs text-indigo-100/70">
                needs your attention
              </span>
            </div>
          </div>
        </div>
      </section>

      <div class="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 class="text-lg font-semibold tracking-tight text-white">
            Workspace overview
          </h2>
          <p class="mt-1 text-sm text-slate-400">
            A quick look at the content you manage.
          </p>
        </div>
        <span class="hidden text-xs text-slate-500 sm:block">Live data</span>
      </div>

      <Show
        when={!loading()}
        fallback={
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <For each={[1, 2, 3, 4, 5, 6, 7, 8]}>
              {() => (
                <Skeleton class="h-44 min-h-44 w-full min-w-0 rounded-2xl" />
              )}
            </For>
          </div>
        }
      >
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <For each={tiles()}>
            {(tile) => {
              const IconComp = tile.icon
              return (
                <Link
                  href={tile.href}
                  class="group relative flex min-h-44 min-w-0 flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-slate-900/70 p-5 text-left shadow-lg shadow-black/10 transition duration-200 hover:-translate-y-0.5 hover:border-white/15 hover:bg-slate-800/80"
                >
                  <div
                    class={`pointer-events-none absolute -top-6 -right-6 h-20 w-20 rounded-full bg-gradient-to-br ${tile.color} opacity-20 blur-2xl transition group-hover:opacity-40`}
                  />
                  <div class="relative flex min-w-0 items-start justify-between gap-3">
                    <div class="min-w-0 flex-1">
                      <div class="text-xs font-medium tracking-wider text-slate-400 uppercase">
                        {tile.label}
                      </div>
                      <div class="mt-3 text-3xl font-semibold tracking-tight text-white tabular-nums sm:text-4xl">
                        {tile.value}
                      </div>
                      <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                        {tile.sublabel}
                      </p>
                    </div>
                    <div
                      class={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${tile.color} text-white shadow-lg`}
                    >
                      <IconComp size={17} />
                    </div>
                  </div>
                  <div class="relative mt-auto flex items-center justify-between gap-2 border-t border-white/[0.07] pt-4 text-xs text-slate-400 transition group-hover:text-white">
                    <span class="truncate">
                      Manage {tile.label.toLowerCase()}
                    </span>
                    <ArrowRightIcon
                      size={12}
                      class="shrink-0 transition group-hover:translate-x-0.5"
                    />
                  </div>
                </Link>
              )
            }}
          </For>
        </div>
      </Show>
    </>
  )
}
