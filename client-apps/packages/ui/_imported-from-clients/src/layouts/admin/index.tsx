import { A, useLocation } from "@solidjs/router"
import {
  Bell,
  Check,
  ChevronRight,
  ChevronsUpDown,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  Store,
  User,
} from "lucide-solid"
import { createEffect, createMemo, createSignal, For, Show, type JSX } from "solid-js"
import brazamLogo from "../../assets/brazam_logo.png"
import { cn } from "../../lib/utils"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../components/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/dropdown-menu"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "../../components/hover-card"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "../../components/sidebar"

export type AdminBrand = {
  id: string
  name: string
  subtitle?: string
  logo?: string
  badge?: string
}

export type AdminNavItem = {
  label: string
  href?: string
  icon?: JSX.Element
  badge?: string | number
  group?: string
  children?: AdminNavItem[]
}

export type AdminLayoutProps = {
  title?: string
  subtitle?: string
  brands?: AdminBrand[]
  activeBrandId?: string
  onBrandSelect?: (brand: AdminBrand) => void
  onAddBrand?: () => void
  navItems?: AdminNavItem[]
  user?: {
    name: string
    email?: string
    avatar?: string
    role?: string
  } | null
  onLogout?: () => void
  headerRight?: JSX.Element
  children: JSX.Element
}

const DEFAULT_NAV_ITEMS: AdminNavItem[] = [
  {
    label: "Dashboard",
    href: "/",
    icon: <LayoutDashboard class="size-4" />,
  },
]

function checkIsPathActive(
  targetHref: string | undefined,
  currentPath: string,
  siblings?: AdminNavItem[]
): boolean {
  if (!targetHref) return false
  if (targetHref === "/") {
    return currentPath === "/"
  }
  if (currentPath === targetHref) {
    return true
  }

  if (siblings && siblings.length > 0) {
    const hasMoreSpecificSibling = siblings.some((sib) => {
      if (!sib.href || sib.href === targetHref) return false
      if (sib.href.length > targetHref.length) {
        return currentPath === sib.href || currentPath.startsWith(sib.href + "/")
      }
      return false
    })
    if (hasMoreSpecificSibling) {
      return false
    }
  }

  return currentPath.startsWith(targetHref + "/")
}

function NavItemRow(props: { item: AdminNavItem }) {
  const location = useLocation()
  const { state, isMobile } = useSidebar()
  const item = props.item

  const hasChildren = () => Array.isArray(item.children) && item.children.length > 0
  const isCollapsed = () => state() === "collapsed" && !isMobile()

  const isChildActive = () => {
    if (!hasChildren()) return false
    return item.children!.some((child) =>
      checkIsPathActive(child.href, location.pathname, item.children)
    )
  }

  const isSelfActive = () => {
    if (!item.href) return false
    return checkIsPathActive(item.href, location.pathname)
  }

  const isItemActive = () => isSelfActive() || isChildActive()

  const [isOpen, setIsOpen] = createSignal(isItemActive())

  createEffect(() => {
    if (isChildActive()) {
      setIsOpen(true)
    }
  })

  return (
    <Show
      when={hasChildren()}
      fallback={
        <SidebarMenuItem>
          <SidebarMenuButton
            as={A}
            href={item.href ?? "#"}
            isActive={isSelfActive()}
            tooltip={item.label}
            class={cn(
              "relative flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-150",
              isSelfActive()
                ? "bg-primary text-primary-foreground font-semibold shadow-xs hover:bg-primary hover:text-primary-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <span class="size-4 shrink-0">{item.icon}</span>
            <span class="truncate flex-1 group-data-[collapsible=icon]:hidden">{item.label}</span>
            <Show when={item.badge}>
              <span class={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold group-data-[collapsible=icon]:hidden transition-colors",
                isSelfActive()
                  ? "bg-amber-500 text-slate-950 font-extrabold shadow-xs"
                  : "bg-primary/10 text-primary"
              )}>
                {item.badge}
              </span>
            </Show>
          </SidebarMenuButton>
        </SidebarMenuItem>
      }
    >
      <Show
        when={!isCollapsed()}
        fallback={
          <SidebarMenuItem>
            <HoverCard openDelay={80} closeDelay={150} placement="right-start" gutter={12}>
              <HoverCardTrigger
                as="div"
                class="w-full flex justify-center"
              >
                <SidebarMenuButton
                  isActive={isItemActive()}
                  class={cn(
                    "relative flex items-center justify-center rounded-xl text-xs font-medium transition-all duration-150 cursor-pointer",
                    isItemActive()
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <span class="size-4 shrink-0">{item.icon}</span>
                </SidebarMenuButton>
              </HoverCardTrigger>
              <HoverCardContent class="w-52 p-1.5 rounded-xl">
                <div class="px-2.5 py-1.5 text-xs font-bold text-foreground border-b border-border/60 mb-1 flex items-center justify-between gap-2">
                  <span class="truncate">{item.label}</span>
                  <Show when={item.badge}>
                    <span class="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                      {item.badge}
                    </span>
                  </Show>
                </div>
                <div class="space-y-0.5">
                  <For each={item.children}>
                    {(child) => {
                      const isChildItemActive = () =>
                        checkIsPathActive(child.href, location.pathname, item.children)

                      return (
                        <A
                          href={child.href ?? "#"}
                          class={cn(
                            "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                            isChildItemActive()
                              ? "bg-primary/15 text-primary font-bold"
                              : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                          )}
                        >
                          <Show when={child.icon}>
                            <span class="size-3.5 shrink-0">{child.icon}</span>
                          </Show>
                          <span class="truncate flex-1">{child.label}</span>
                          <Show when={child.badge}>
                            <span
                              class={cn(
                                "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold transition-colors",
                                isChildItemActive()
                                  ? "bg-amber-500 text-slate-950 font-extrabold shadow-xs"
                                  : "bg-primary/10 text-primary"
                              )}
                            >
                              {child.badge}
                            </span>
                          </Show>
                        </A>
                      )
                    }}
                  </For>
                </div>
              </HoverCardContent>
            </HoverCard>
          </SidebarMenuItem>
        }
      >
        <Collapsible open={isOpen()} onOpenChange={setIsOpen} class="group/collapsible w-full">
        <SidebarMenuItem>
          <CollapsibleTrigger
            as={SidebarMenuButton}
            isActive={isItemActive()}
            tooltip={item.label}
            class={cn(
              "relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-150 cursor-pointer",
              isItemActive() && !isOpen()
                ? "bg-primary/10 text-primary font-semibold"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
          >
            <span class="size-4 shrink-0">{item.icon}</span>
            <span class="truncate flex-1 group-data-[collapsible=icon]:hidden text-left">{item.label}</span>
            <Show when={item.badge}>
              <span class={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold group-data-[collapsible=icon]:hidden transition-colors",
                isItemActive()
                  ? "bg-amber-500 text-slate-950 font-extrabold shadow-xs"
                  : "bg-primary/10 text-primary"
              )}>
                {item.badge}
              </span>
            </Show>
            <ChevronRight class="size-3.5 shrink-0 transition-transform duration-300 ease-in-out group-data-[expanded]/collapsible:rotate-90 group-data-[collapsible=icon]:hidden text-muted-foreground" />
          </CollapsibleTrigger>
          <CollapsibleContent class="overflow-hidden transition-all">
            <SidebarMenuSub class="mt-1 space-y-0.5 border-l-2 border-primary/20 ml-4 pl-2">
              <For each={item.children}>
                {(child) => {
                  const isChildItemActive = () =>
                    checkIsPathActive(child.href, location.pathname, item.children)

                  return (
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        as={A}
                        href={child.href ?? "#"}
                        isActive={isChildItemActive()}
                        class={cn(
                          "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                          isChildItemActive()
                            ? "bg-primary/15 text-primary font-bold"
                            : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        )}
                      >
                        <Show when={child.icon}>
                          <span class="size-3.5 shrink-0">{child.icon}</span>
                        </Show>
                        <span class="truncate flex-1">{child.label}</span>
                        <Show when={child.badge}>
                          <span class={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold transition-colors",
                            isChildItemActive()
                              ? "bg-amber-500 text-slate-950 font-extrabold shadow-xs"
                              : "bg-primary/10 text-primary"
                          )}>
                            {child.badge}
                          </span>
                        </Show>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  )
                }}
              </For>
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
      </Show>
    </Show>
  )
}

export default function AdminLayout(props: AdminLayoutProps) {
  const items = () => props.navItems ?? DEFAULT_NAV_ITEMS

  const selectedBrand = createMemo(() => {
    if (props.brands && props.brands.length > 0) {
      if (props.activeBrandId) {
        const found = props.brands.find((b) => b.id === props.activeBrandId)
        if (found) return found
      }
      return props.brands[0]
    }
    return {
      id: "default",
      name: props.title ?? "KainMart",
      subtitle: props.subtitle ?? "Partner Portal",
      badge: "Main",
    }
  })

  const groupedItems = createMemo(() => {
    const result: Record<string, AdminNavItem[]> = {}
    const allItems = items()

    for (const item of allItems) {
      const groupName = item.group ?? "Menu"
      if (!result[groupName]) {
        result[groupName] = []
      }
      result[groupName].push(item)
    }
    return result
  })

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" class="border-r border-sidebar-border/70 bg-sidebar shadow-xs">
        <SidebarHeader class="p-2.5">
          <Show
            when={props.brands && props.brands.length > 0}
            fallback={
              <div class="flex items-center gap-2.5 overflow-hidden rounded-xl border border-sidebar-border/60 bg-sidebar-accent/20 p-2 shadow-xs">
                <div class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white p-1 shadow-sm border border-border/40">
                  <img
                    src={brazamLogo}
                    alt="Brazam Logo"
                    class="size-full object-contain"
                  />
                </div>
                <div class="flex flex-col leading-tight group-data-[collapsible=icon]:hidden overflow-hidden">
                  <span class="truncate text-sm font-bold tracking-tight text-sidebar-foreground">
                    {props.title ?? "KainMart"}
                  </span>
                  <Show when={props.subtitle}>
                    <span class="truncate text-xs font-medium text-muted-foreground">
                      {props.subtitle}
                    </span>
                  </Show>
                </div>
              </div>
            }
          >
            <DropdownMenu placement="bottom-start">
              <DropdownMenuTrigger
                as="button"
                class="flex w-full items-center gap-2.5 rounded-xl border border-sidebar-border/60 bg-sidebar-accent/30 p-2 text-left transition-all hover:bg-sidebar-accent hover:border-sidebar-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1.5"
              >
                <div class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/85 text-primary-foreground font-bold shadow-xs">
                  <Show
                    when={selectedBrand()?.logo}
                    fallback={<Store class="size-4" />}
                  >
                    <img
                      src={selectedBrand().logo}
                      alt={selectedBrand().name}
                      class="size-5 object-contain"
                    />
                  </Show>
                </div>
                <div class="flex flex-1 flex-col overflow-hidden text-left leading-tight group-data-[collapsible=icon]:hidden">
                  <div class="flex items-center justify-between gap-1">
                    <span class="truncate text-xs font-bold tracking-tight text-sidebar-foreground">
                      {selectedBrand()?.name}
                    </span>
                    <Show when={selectedBrand()?.badge}>
                      <span class="shrink-0 rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                        {selectedBrand()?.badge}
                      </span>
                    </Show>
                  </div>
                  <Show when={selectedBrand()?.subtitle}>
                    <span class="truncate text-[11px] text-muted-foreground">
                      {selectedBrand()?.subtitle}
                    </span>
                  </Show>
                </div>
                <ChevronsUpDown class="size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden" />
              </DropdownMenuTrigger>
              <DropdownMenuContent class="w-64 p-1.5 shadow-xl border-border/80 z-50">
                <DropdownMenuLabel class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2 py-1">
                  Brand & Outlet Active
                </DropdownMenuLabel>
                <DropdownMenuGroup class="space-y-0.5">
                  <For each={props.brands}>
                    {(brand) => {
                      const isSelected = () => brand.id === selectedBrand()?.id
                      return (
                        <DropdownMenuItem
                          onClick={() => props.onBrandSelect?.(brand)}
                          class={cn(
                            "flex items-center gap-2.5 rounded-lg px-2.5 py-2 cursor-pointer transition-colors",
                            isSelected() && "bg-primary/10 text-primary font-medium"
                          )}
                        >
                          <div class={cn(
                            "flex size-7 shrink-0 items-center justify-center rounded-md font-bold text-xs",
                            isSelected() ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted text-muted-foreground"
                          )}>
                            <Show when={brand.logo} fallback={<Store class="size-3.5" />}>
                              <img src={brand.logo} alt={brand.name} class="size-4 object-contain" />
                            </Show>
                          </div>
                          <div class="flex flex-1 flex-col leading-tight overflow-hidden">
                            <span class="truncate text-xs font-semibold">{brand.name}</span>
                            <Show when={brand.subtitle}>
                              <span class="truncate text-[10px] text-muted-foreground">{brand.subtitle}</span>
                            </Show>
                          </div>
                          <Show when={isSelected()}>
                            <Check class="size-4 shrink-0 text-primary" />
                          </Show>
                        </DropdownMenuItem>
                      )
                    }}
                  </For>
                </DropdownMenuGroup>
                <Show when={props.onAddBrand}>
                  <DropdownMenuSeparator class="my-1" />
                  <DropdownMenuItem
                    onClick={() => props.onAddBrand?.()}
                    class="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-primary font-medium cursor-pointer hover:bg-primary/10"
                  >
                    <Plus class="size-3.5" />
                    <span>Tambah Brand / Outlet</span>
                  </DropdownMenuItem>
                </Show>
              </DropdownMenuContent>
            </DropdownMenu>
          </Show>
        </SidebarHeader>

        <SidebarContent class="px-2 py-1 group-data-[collapsible=icon]:px-0">
          <For each={Object.entries(groupedItems())}>
            {([groupLabel, navGroupItems]) => (
              <SidebarGroup class="py-1">
                <SidebarGroupLabel class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 px-2.5 mb-1 group-data-[collapsible=icon]:hidden">
                  {groupLabel}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu class="gap-1">
                    <For each={navGroupItems}>
                      {(item) => <NavItemRow item={item} />}
                    </For>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </For>
        </SidebarContent>

        <SidebarFooter class="border-t border-sidebar-border/60 p-2.5 text-center group-data-[collapsible=icon]:hidden">
          <span class="text-[10px] text-muted-foreground font-medium">
            KainMart Platform v2.4 • System Normal
          </span>
        </SidebarFooter>

        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header class="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-background/80 backdrop-blur-md px-4 sticky top-0 z-10 transition-all">
          <div class="flex items-center gap-3 overflow-hidden">
            <SidebarTrigger class="rounded-lg hover:bg-accent" />
          </div>

          <div class="flex items-center gap-2">
            <Show when={props.headerRight}>{props.headerRight}</Show>

            <DropdownMenu placement="bottom-end">
              <DropdownMenuTrigger
                as="button"
                aria-label="Notifikasi"
                class="relative flex size-8 items-center justify-center rounded-full border border-border/60 bg-background text-foreground transition-all hover:bg-accent hover:border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shadow-2xs cursor-pointer"
              >
                <Bell class="size-4 text-muted-foreground" />
                <span class="absolute top-1 right-1 size-2 rounded-full bg-red-500 ring-2 ring-background animate-pulse" />
              </DropdownMenuTrigger>

              <DropdownMenuContent class="w-72 p-2 shadow-xl border-border/80 z-50">
                <DropdownMenuLabel class="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2 py-1">
                  Notifikasi
                </DropdownMenuLabel>
                <div class="space-y-1 my-1 text-xs">
                  <div class="p-2 rounded-lg bg-primary/5 border border-primary/10 flex flex-col gap-0.5">
                    <div class="flex items-center justify-between font-bold text-foreground">
                      <span>Transaksi POS Baru</span>
                      <span class="text-[10px] text-muted-foreground font-normal">2m lalu</span>
                    </div>
                    <p class="text-[11px] text-muted-foreground">Pembayaran QRIS #TRX-1092 sebesar Rp 145.000 berhasil.</p>
                  </div>
                  <div class="p-2 rounded-lg hover:bg-muted/50 flex flex-col gap-0.5">
                    <div class="flex items-center justify-between font-bold text-foreground">
                      <span>Peringatan Stok</span>
                      <span class="text-[10px] text-muted-foreground font-normal">1j lalu</span>
                    </div>
                    <p class="text-[11px] text-muted-foreground">Stok Susu UHT Full Cream sisa 4 Karton.</p>
                  </div>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            <Show when={props.user}>
              {(currentUser) => {
                const getInitials = (name: string) => {
                  const parts = name.trim().split(" ")
                  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
                  return name.slice(0, 2).toUpperCase()
                }

                return (
                  <DropdownMenu placement="bottom-end">
                    <DropdownMenuTrigger
                      as="button"
                      class="flex items-center gap-2 rounded-full border border-border/60 bg-background p-1 pl-1 pr-2.5 text-left transition-all hover:bg-accent hover:border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shadow-2xs cursor-pointer"
                    >
                      <div class="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white font-semibold text-[11px] shadow-xs border border-white/10">
                        <Show
                          when={currentUser().avatar}
                          fallback={getInitials(currentUser().name)}
                        >
                          <img
                            src={currentUser().avatar}
                            alt={currentUser().name}
                            class="size-full rounded-full object-cover"
                          />
                        </Show>
                        <span class="absolute -bottom-0.5 -right-0.5 size-2 rounded-full bg-emerald-500 ring-2 ring-background" />
                      </div>

                      <div class="hidden sm:flex flex-col overflow-hidden leading-tight text-left">
                        <span class="truncate text-xs font-semibold text-foreground">
                          {currentUser().name}
                        </span>
                        <Show when={currentUser().role ?? currentUser().email}>
                          <span class="truncate text-[10px] text-muted-foreground">
                            {currentUser().role ?? currentUser().email}
                          </span>
                        </Show>
                      </div>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent class="w-56 p-1.5 shadow-xl border-border/80 z-50">
                      <div class="flex items-center gap-2.5 p-2 bg-muted/40 rounded-lg mb-1">
                        <div class="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white text-xs font-bold">
                          {getInitials(currentUser().name)}
                        </div>
                        <div class="flex flex-1 flex-col leading-tight overflow-hidden">
                          <span class="truncate text-xs font-bold">{currentUser().name}</span>
                          <Show when={currentUser().email}>
                            <span class="truncate text-[10px] text-muted-foreground">{currentUser().email}</span>
                          </Show>
                        </div>
                      </div>

                      <DropdownMenuSeparator class="my-1" />

                      <DropdownMenuItem
                        as={A}
                        href="/profile"
                        class="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-foreground font-medium cursor-pointer hover:bg-accent"
                      >
                        <User class="size-3.5 text-muted-foreground" />
                        <span>My Profile</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        as={A}
                        href="/settings"
                        class="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-foreground font-medium cursor-pointer hover:bg-accent"
                      >
                        <Settings class="size-3.5 text-muted-foreground" />
                        <span>Setting</span>
                      </DropdownMenuItem>

                      <DropdownMenuSeparator class="my-1" />

                      <Show when={props.onLogout}>
                        <DropdownMenuItem
                          onClick={props.onLogout}
                          class="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-destructive font-medium cursor-pointer focus:bg-destructive/10 focus:text-destructive"
                        >
                          <LogOut class="size-3.5" />
                          <span>Keluar dari Akun</span>
                        </DropdownMenuItem>
                      </Show>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )
              }}
            </Show>
          </div>
        </header>

        <main class="flex-1 p-6">{props.children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}

export { AdminLayout }