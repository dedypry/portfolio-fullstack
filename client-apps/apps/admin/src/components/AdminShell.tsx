import {
  For,
  Show,
  createEffect,
  createSignal,
  onSettled,
  type ParentComponent,
} from "solid-js"
import { Link, useRouter, type AdminNotifications } from "@repo/libs"
import { resolveProfileAvatarUrl } from "@repo/utils"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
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
  CategoryIcon,
  CommentIcon,
  DashboardIcon,
  InboxIcon,
  LogoutIcon,
  NewsletterIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  SettingsIcon,
  UserIcon,
} from "./Icons.tsx"

const SIDEBAR_COLLAPSED_KEY = "dedypry:admin-sidebar-collapsed"

function readSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return true
  const saved = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY)
  if (saved !== null) return saved === "1"
  return window.innerWidth < 768
}

interface NavItem {
  href: string
  label: string
  icon: (props: { size?: number; class?: string }) => unknown
  exact?: boolean
  badgeKey?: "pendingComments" | "unreadMessages"
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: DashboardIcon, exact: true },
    ],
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
      {
        href: "/newsletter",
        label: "Newsletter",
        icon: NewsletterIcon,
      },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/blogs", label: "Blog posts", icon: BlogIcon },
      {
        href: "/blogs/categories",
        label: "Blog categories",
        icon: CategoryIcon,
      },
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
  const [sidebarCollapsed, setSidebarCollapsed] = createSignal(
    readSidebarCollapsed()
  )

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0")
      return next
    })
  }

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
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        setSidebarCollapsed(true)
      }
    }
  )

  const avatarSrc = () =>
    resolveProfileAvatarUrl(profileAvatarUrl() ?? user()?.avatarUrl)

  const userInitials = () => {
    const source = (user()?.name ?? user()?.email ?? "AD").trim()
    const parts = source.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
    }
    return source.slice(0, 2).toUpperCase()
  }

  const pathMatchesNav = (path: string, href: string, exact?: boolean) => {
    if (exact) return path === href
    return path === href || path.startsWith(`${href}/`)
  }

  const isActive = (href: string, exact?: boolean, siblingHrefs?: string[]) => {
    const path = router.pathname()
    if (!pathMatchesNav(path, href, exact)) return false

    const peers = siblingHrefs ?? []
    const moreSpecificMatch = peers.some(
      (other) =>
        other !== href &&
        other.length > href.length &&
        pathMatchesNav(path, other)
    )
    return !moreSpecificMatch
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
      <div class="relative flex min-h-screen">
        {/* Mobile backdrop overlay when sidebar drawer is open */}
        <Show when={!sidebarCollapsed()}>
          <div
            class="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm md:hidden"
            onClick={() => setSidebarCollapsed(true)}
            aria-hidden="true"
          />
        </Show>

        <aside
          class={[
            "fixed inset-y-0 left-0 z-50 flex h-full flex-col border-r border-white/10 bg-slate-950/95 backdrop-blur transition-all duration-300 ease-out md:sticky md:top-0 md:h-screen md:shrink-0",
            sidebarCollapsed()
              ? "-translate-x-full md:translate-x-0 md:w-[4.5rem]"
              : "translate-x-0 w-64 md:w-60",
          ]}
          aria-expanded={sidebarCollapsed() ? "false" : "true"}
        >
          <div
            class={[
              "py-5 transition-[padding] duration-300",
              sidebarCollapsed() ? "px-2.5" : "px-5",
            ]}
          >
            <Link
              href="/"
              title="dedypry Admin"
              class={[
                "flex items-center text-sm font-semibold tracking-tight",
                sidebarCollapsed() ? "justify-center" : "gap-3",
              ]}
            >
              <img
                src={avatarSrc()}
                alt=""
                width={36}
                height={36}
                class="h-9 w-9 shrink-0 rounded-xl object-cover shadow-lg shadow-indigo-900/30 ring-1 ring-white/10"
              />
              <Show when={!sidebarCollapsed()}>
                <span class="leading-tight">
                  dedypry
                  <span class="block text-xs font-normal text-slate-400">
                    Admin Panel
                  </span>
                </span>
              </Show>
            </Link>
          </div>

          <nav
            aria-label="Admin sections"
            class={[
              "flex-1 overflow-x-hidden overflow-y-auto pt-2 pb-5",
              sidebarCollapsed() ? "px-2" : "px-3",
            ]}
          >
            <For each={NAV_GROUPS}>
              {(group) => (
                <div class="mb-4 last:mb-0">
                  <Show
                    when={!sidebarCollapsed()}
                    fallback={
                      <div
                        class="mx-auto my-2 h-px w-8 bg-white/10"
                        aria-hidden="true"
                      />
                    }
                  >
                    <div class="px-3 pt-1 pb-2 text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase select-none">
                      {group.title}
                    </div>
                  </Show>
                  <ul class="space-y-0.5">
                    <For each={group.items}>
                      {(item) => {
                        const active = () =>
                          isActive(
                            item.href,
                            item.exact,
                            group.items.map((nav) => nav.href)
                          )
                        const count = () => badgeCount(item.badgeKey)
                        const IconComp = item.icon
                        return (
                          <li>
                            <Link
                              href={item.href}
                              title={item.label}
                              class={[
                                "group relative flex items-center rounded-lg py-2 text-sm transition",
                                sidebarCollapsed()
                                  ? "justify-center px-2"
                                  : "gap-3 px-3",
                                active()
                                  ? "bg-white/10 text-white shadow-inner"
                                  : "text-slate-400 hover:bg-white/5 hover:text-white",
                              ]}
                            >
                              <span
                                class={[
                                  "relative shrink-0 transition",
                                  active()
                                    ? "text-indigo-300"
                                    : "text-slate-500 group-hover:text-slate-300",
                                ]}
                              >
                                {IconComp({ size: 15 }) as never}
                                <Show when={sidebarCollapsed() && count() > 0}>
                                  <span class="absolute -top-1.5 -right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-slate-950" />
                                </Show>
                              </span>
                              <Show when={!sidebarCollapsed()}>
                                <span class="flex-1 truncate">
                                  {item.label}
                                </span>
                                <Show when={count() > 0}>
                                  <span class="grid h-5 min-w-[20px] shrink-0 place-items-center rounded-full bg-rose-500/90 px-1.5 text-[10px] font-semibold text-white tabular-nums">
                                    {count() > 99 ? "99+" : count()}
                                  </span>
                                </Show>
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
          <header class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-slate-950/85 px-4 backdrop-blur sm:px-6 lg:px-10">
            <div class="flex min-w-0 items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={toggleSidebar}
                class="shrink-0 border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label={
                  sidebarCollapsed() ? "Expand sidebar" : "Collapse sidebar"
                }
                title={
                  sidebarCollapsed() ? "Expand sidebar" : "Collapse sidebar"
                }
              >
                <Show
                  when={sidebarCollapsed()}
                  fallback={<PanelLeftCloseIcon size={18} />}
                >
                  <PanelLeftOpenIcon size={18} />
                </Show>
              </Button>
              <span class="hidden truncate text-xs text-slate-400 sm:block">
                Portfolio &amp; Blog CMS
              </span>
            </div>

            <div class="flex items-center gap-3">
              <div class="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  class="relative border-white/10 bg-white/5 text-slate-300 hover:text-white"
                  onClick={() => {
                    setBellOpen((v) => {
                      const next = !v
                      if (next) setMenuOpen(false)
                      return next
                    })
                  }}
                  aria-label="Notifications"
                >
                  <BellIcon size={16} />
                  <Show
                    when={(notifications()?.counts.actionableTotal ?? 0) > 0}
                  >
                    <span class="absolute -top-1 -right-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {notifications()!.counts.actionableTotal}
                    </span>
                  </Show>
                </Button>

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
                    <AvatarImage
                      src={avatarSrc()}
                      alt={user()?.name ?? "Admin"}
                      class="object-top"
                    />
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

                  <DropdownMenuItem
                    onSelect={() => router.navigate("/profile")}
                  >
                    <UserIcon size={14} class="text-slate-400" />
                    <span>Profile</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onSelect={() => router.navigate("/settings")}
                  >
                    <SettingsIcon size={14} class="text-slate-400" />
                    <span>Settings</span>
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

          <div class="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-5 lg:px-6 lg:py-6">
            {props.children}
          </div>
        </main>
      </div>
    </div>
  )
}
