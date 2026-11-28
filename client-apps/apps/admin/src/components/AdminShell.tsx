import { For, Show, createEffect, createSignal, onSettled, type ParentComponent } from "solid-js"
import { Link, resolveAssetUrl, useRouter, type AdminNotifications } from "@repo/libs"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui"
import { useAuth } from "../context/AuthContext.tsx"
import { fetchAdminProfile, fetchNotifications } from "../lib/api.ts"
import {
  BellIcon,
  BlogIcon,
  BriefcaseIcon,
  CommentIcon,
  DashboardIcon,
  GraduationIcon,
  InboxIcon,
  LogoutIcon,
  ProjectIcon,
  SkillsIcon,
  UserIcon,
} from "./Icons.tsx"

interface NavItem {
  href: string
  label: string
  icon: (props: { size?: number; class?: string }) => unknown
  exact?: boolean
  badgeKey?: "pendingComments" | "unreadMessages"
}

const NAV_GROUPS: { title: string | null; items: NavItem[] }[] = [
  {
    title: null,
    items: [{ href: "/", label: "Dashboard", icon: DashboardIcon, exact: true }],
  },
  {
    title: "Engagement",
    items: [
      {
        href: "/messages",
        label: "Inbox",
        icon: InboxIcon,
        badgeKey: "unreadMessages",
      },
      {
        href: "/comments",
        label: "Comments",
        icon: CommentIcon,
        badgeKey: "pendingComments",
      },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/blogs", label: "Blog posts", icon: BlogIcon },
      { href: "/projects", label: "Projects", icon: ProjectIcon },
    ],
  },
  {
    title: "Identity",
    items: [
      { href: "/profile", label: "Profile", icon: UserIcon },
      { href: "/experiences", label: "Experience", icon: BriefcaseIcon },
      { href: "/education", label: "Education", icon: GraduationIcon },
      { href: "/skills", label: "Skills", icon: SkillsIcon },
    ],
  },
]

export const AdminShell: ParentComponent = (props) => {
  const { user, logout } = useAuth()
  const router = useRouter()

  const [notifications, setNotifications] =
    createSignal<AdminNotifications | null>(null)
  const [bellOpen, setBellOpen] = createSignal(false)
  const [menuOpen, setMenuOpen] = createSignal(false)
  const [profileAvatarUrl, setProfileAvatarUrl] = createSignal<string | null>(
    null
  )

  const loadNotifications = () => {
    fetchNotifications()
      .then((res) => setNotifications(res))
      .catch(() => {})
  }

  onSettled(() => {
    fetchAdminProfile()
      .then((prof) => {
        if (prof?.avatarUrl) {
          setProfileAvatarUrl(prof.avatarUrl)
        }
      })
      .catch(() => {})
  })

  createEffect(
    () => router.pathname(),
    () => {
      loadNotifications()
      setBellOpen(false)
      setMenuOpen(false)
    }
  )

  const avatarSrc = () =>
    resolveAssetUrl(profileAvatarUrl() ?? user()?.avatarUrl)

  const userInitials = () => {
    const source = (user()?.name ?? user()?.email ?? "AD").trim()
    const parts = source.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
    }
    return source.slice(0, 2).toUpperCase()
  }

  const isActive = (href: string, exact?: boolean) => {
    const path = router.pathname()
    if (exact) return path === href
    return path === href || path.startsWith(href + "/")
  }

  const badgeCount = (key?: "pendingComments" | "unreadMessages") => {
    if (!key) return 0
    return notifications()?.counts[key] ?? 0
  }

  const handleLogout = async () => {
    await logout()
    router.navigate("/login", { replace: true })
  }

  return (
    <div class="min-h-screen bg-slate-950 text-slate-100">
      <div class="flex">
        <aside class="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-white/10 bg-slate-950/95 backdrop-blur">
          <div class="px-5 py-5">
            <Link
              href="/"
              class="flex items-center gap-3 text-sm font-semibold tracking-tight"
            >
              <span class="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-900/30">
                DP
              </span>
              <span class="leading-tight">
                dedypry
                <span class="block text-xs font-normal text-slate-400">
                  Admin Panel
                </span>
              </span>
            </Link>
          </div>

          <nav
            aria-label="Admin sections"
            class="flex-1 overflow-y-auto px-3 pt-2 pb-6"
          >
            <For each={NAV_GROUPS}>
              {(group) => (
                <div class="mb-4 last:mb-0">
                  <Show when={group.title}>
                    {(title) => (
                      <div class="px-3 pt-2 pb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                        {title()}
                      </div>
                    )}
                  </Show>
                  <ul class="space-y-0.5">
                    <For each={group.items}>
                      {(item) => {
                        const active = () => isActive(item.href, item.exact)
                        const count = () => badgeCount(item.badgeKey)
                        const IconComp = item.icon
                        return (
                          <li>
                            <Link
                              href={item.href}
                              class={[
                                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                                active()
                                  ? "bg-white/10 text-white shadow-inner"
                                  : "text-slate-400 hover:bg-white/5 hover:text-white",
                              ]}
                            >
                              <span
                                class={[
                                  "shrink-0 transition",
                                  active()
                                    ? "text-indigo-300"
                                    : "text-slate-500 group-hover:text-slate-300",
                                ]}
                              >
                                {IconComp({ size: 15 }) as never}
                              </span>
                              <span class="flex-1">{item.label}</span>
                              <Show when={count() > 0}>
                                <span class="grid h-5 min-w-[20px] place-items-center rounded-full bg-rose-500/90 px-1.5 text-[10px] font-semibold text-white tabular-nums">
                                  {count() > 99 ? "99+" : count()}
                                </span>
                              </Show>
                            </Link>
                          </li>
                        )
                      }}
                    </For>
                  </ul>
                </div>
              )}
            </For>
          </nav>
        </aside>

        <main class="flex min-h-screen min-w-0 flex-1 flex-col">
          <header class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-slate-950/85 px-6 backdrop-blur lg:px-10">
            <div class="text-xs text-slate-400">
              Portfolio &amp; Blog CMS
            </div>

            <div class="flex items-center gap-3">
              <div class="relative">
                <button
                  type="button"
                  onClick={() => {
                    setBellOpen((v) => {
                      const next = !v
                      if (next) setMenuOpen(false)
                      return next
                    })
                  }}
                  class="relative grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                  aria-label="Notifications"
                >
                  <BellIcon size={16} />
                  <Show when={(notifications()?.counts.actionableTotal ?? 0) > 0}>
                    <span class="absolute -top-1 -right-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {notifications()!.counts.actionableTotal}
                    </span>
                  </Show>
                </button>

                <Show when={bellOpen()}>
                  <div class="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl">
                    <div class="border-b border-white/10 px-4 py-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                      Notifications
                    </div>
                    <div class="max-h-80 overflow-y-auto p-2">
                      <Show
                        when={(notifications()?.actionable.length ?? 0) > 0}
                        fallback={
                          <div class="px-3 py-6 text-center text-xs text-slate-500">
                            All caught up — no pending items.
                          </div>
                        }
                      >
                        <For each={notifications()?.actionable ?? []}>
                          {(item) => (
                            <Link
                              href={item.href}
                              onClick={() => setBellOpen(false)}
                              class="block rounded-xl px-3 py-2.5 transition hover:bg-white/5"
                            >
                              <div class="text-xs font-semibold text-white">
                                {item.title}
                              </div>
                              <div class="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                                {item.preview}
                              </div>
                            </Link>
                          )}
                        </For>
                      </Show>
                    </div>
                  </div>
                </Show>
              </div>

              <DropdownMenu
                open={menuOpen()}
                onOpenChange={(next) => {
                  setMenuOpen(next)
                  if (next) setBellOpen(false)
                }}
              >
                <DropdownMenuTrigger
                  aria-label="Account menu"
                  class="rounded-full transition hover:opacity-95 focus-visible:ring-2 focus-visible:ring-indigo-400/60"
                >
                  <Avatar class="h-9 w-9 border border-white/15 bg-gradient-to-br from-indigo-500/30 to-violet-500/30 ring-1 ring-white/10 transition hover:ring-indigo-400/60">
                    <Show when={avatarSrc()}>
                      {(src) => (
                        <AvatarImage
                          src={src()}
                          alt={user()?.name ?? "Admin"}
                          class="object-top"
                        />
                      )}
                    </Show>
                    <AvatarFallback>{userInitials()}</AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="right" class="w-60">
                  <DropdownMenuLabel>
                    <div class="flex items-center justify-between gap-2">
                      <span class="truncate text-sm font-semibold text-white">
                        {user()?.name ?? "Admin"}
                      </span>
                      <Badge class="shrink-0 px-2 py-0.5 text-[10px]">
                        {user()?.role}
                      </Badge>
                    </div>
                    <Show when={user()?.email}>
                      {(email) => (
                        <p class="mt-0.5 truncate text-xs text-slate-400">
                          {email()}
                        </p>
                      )}
                    </Show>
                  </DropdownMenuLabel>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem onSelect={() => router.navigate("/profile")}>
                    <UserIcon size={14} class="text-slate-400" />
                    <span>Profile</span>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => void handleLogout()}
                  >
                    <LogoutIcon size={14} />
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <div class="mx-auto w-full max-w-6xl flex-1 px-6 py-8 lg:px-10 lg:py-10">
            {props.children}
          </div>
        </main>
      </div>
    </div>
  )
}
