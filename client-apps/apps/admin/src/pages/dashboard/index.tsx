import { For, Show, createSignal, onSettled } from "solid-js"
import { type AdminDashboardStats } from "@repo/libs"
import { Skeleton } from "@repo/ui"
import { LinkButton } from "../../components/AdminUi.tsx"
import { PageHeader } from "../../components/FormPrimitives.tsx"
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
        href: "/experiences",
        color: "from-emerald-500 to-teal-500",
      },
      {
        label: "Education",
        value: s.education,
        sublabel: "degrees & courses",
        icon: GraduationIcon,
        href: "/education",
        color: "from-amber-500 to-orange-500",
      },
      {
        label: "Projects",
        value: s.projects,
        sublabel: "portfolio entries",
        icon: ProjectIcon,
        href: "/projects",
        color: "from-rose-500 to-pink-500",
      },
      {
        label: "Skills",
        value: s.skills,
        sublabel: "across all groups",
        icon: SkillsIcon,
        href: "/skills",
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
      <PageHeader
        title={`Welcome back, ${firstName()}.`}
        subtitle="Snapshot of everything you currently manage."
      />

      <Show
        when={!loading()}
        fallback={
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton class="h-40 w-full rounded-2xl" />
            <Skeleton class="h-40 w-full rounded-2xl" />
            <Skeleton class="h-40 w-full rounded-2xl" />
          </div>
        }
      >
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <For each={tiles()}>
            {(tile) => {
              const IconComp = tile.icon
              return (
                <LinkButton
                  href={tile.href}
                  variant="ghost"
                  class="group relative h-auto w-full overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-5 text-left transition hover:border-white/20 hover:bg-white/10"
                >
                  <div
                    class={`absolute -top-6 -right-6 h-20 w-20 rounded-full bg-gradient-to-br ${tile.color} opacity-20 blur-2xl transition group-hover:opacity-40`}
                  />
                  <div class="flex items-start justify-between">
                    <div>
                      <div class="text-xs font-medium tracking-wider text-slate-400 uppercase">
                        {tile.label}
                      </div>
                      <div class="mt-2 text-3xl font-semibold tracking-tight text-white">
                        {tile.value}
                      </div>
                      <div class="mt-1 text-xs text-slate-400">
                        {tile.sublabel}
                      </div>
                    </div>
                    <div
                      class={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${tile.color} text-white shadow-lg`}
                    >
                      {IconComp({ size: 17 }) as never}
                    </div>
                  </div>
                  <div class="mt-6 flex items-center gap-2 text-xs text-slate-400 transition group-hover:text-white">
                    Manage
                    <ArrowRightIcon
                      size={12}
                      class="transition group-hover:translate-x-0.5"
                    />
                  </div>
                </LinkButton>
              )
            }}
          </For>
        </div>
      </Show>
    </>
  )
}
