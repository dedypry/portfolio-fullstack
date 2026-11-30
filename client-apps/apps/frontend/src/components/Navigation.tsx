import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  onSettled,
} from "solid-js"
import { Link, useRouter, type PortfolioResponse } from "@repo/libs"
import { resolveProfileAvatarUrl } from "@repo/utils"
import { useTheme } from "../context/ThemeContext.tsx"
import { useFrontendI18n } from "../i18n/context.tsx"
import { generateCV } from "../utils/cvGenerator.ts"
import {
  CloseIcon,
  CommandIcon,
  DownloadIcon,
  MenuIcon,
  MoonIcon,
  SunIcon,
} from "./Icons.tsx"

interface NavigationProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand?: () => void
}

const SECTION_IDS = ["about", "experience", "projects", "skills", "contact"]

export function Navigation(props: NavigationProps) {
  const { locale, toggleLocale, dict } = useFrontendI18n()
  const { theme, toggleTheme } = useTheme()
  const router = useRouter()

  const brandAvatar = createMemo(() =>
    resolveProfileAvatarUrl(props.portfolio?.profile.avatarUrl ?? undefined)
  )

  const brandInitials = createMemo(
    () => props.portfolio?.profile.initials?.trim() || "DP"
  )

  const [scrolled, setScrolled] = createSignal(false)
  const [brandPhoto, setBrandPhoto] = createSignal(false)
  const [mobileOpen, setMobileOpen] = createSignal(false)
  const [downloadingCv, setDownloadingCv] = createSignal(false)
  const [activeSection, setActiveSection] = createSignal("")
  const [navIndicator, setNavIndicator] = createSignal({
    left: 0,
    width: 0,
    visible: false,
  })

  let navLinksWrapRef: HTMLDivElement | undefined

  const isHome = createMemo(() => {
    const p = router.pathname()
    return p === "/" || p === "/en" || p === "/id"
  })

  const isBlog = createMemo(() => router.pathname().includes("/blog"))

  const showBrandPhoto = createMemo(() => !isHome() || brandPhoto())

  onSettled(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18)
      if (!isHome()) {
        setBrandPhoto(true)
        return
      }
      const anchor = document.getElementById("hero-brand-anchor")
      if (anchor) {
        const rect = anchor.getBoundingClientRect()
        setBrandPhoto(rect.top <= 88)
      } else {
        setBrandPhoto(window.scrollY > 280)
      }
      let current = ""
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id)
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= 140) {
          current = id
        }
      }
      setActiveSection(current)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
    }
  })

  const navLinks = createMemo(() => {
    const d = dict()
    return [
      { id: "about", label: d.nav.about, href: "/#about" },
      { id: "experience", label: d.nav.experience, href: "/#experience" },
      { id: "projects", label: d.nav.projects, href: "/#projects" },
      { id: "skills", label: d.nav.skills, href: "/#skills" },
      { id: "contact", label: d.nav.contact, href: "/#contact" },
    ]
  })

  const activeNavId = createMemo(() => {
    if (isBlog()) return "blog"
    if (!isHome()) return ""
    return activeSection()
  })

  const syncNavIndicator = () => {
    const wrap = navLinksWrapRef
    const id = activeNavId()
    if (!wrap || !id) {
      setNavIndicator({ left: 0, width: 0, visible: false })
      return
    }
    const el = wrap.querySelector<HTMLElement>(`[data-nav-id="${id}"]`)
    if (!el) {
      setNavIndicator({ left: 0, width: 0, visible: false })
      return
    }
    const labelEl =
      el.querySelector<HTMLElement>("[data-nav-label]") ?? el
    const wrapRect = wrap.getBoundingClientRect()
    const labelRect = labelEl.getBoundingClientRect()
    const inset = 4
    const width = Math.max(12, labelRect.width - inset * 2)
    const left = labelRect.left - wrapRect.left + (labelRect.width - width) / 2
    setNavIndicator({
      left,
      width,
      visible: true,
    })
  }

  createEffect(
    () => [activeNavId(), locale(), navLinks().map((l) => l.label).join("|")] as const,
    () => {
      requestAnimationFrame(syncNavIndicator)
    }
  )

  onSettled(() => {
    const onResize = () => syncNavIndicator()
    window.addEventListener("resize", onResize, { passive: true })
    const wrap = navLinksWrapRef
    let ro: ResizeObserver | undefined
    if (wrap && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onResize)
      ro.observe(wrap)
    }
    requestAnimationFrame(syncNavIndicator)
    return () => {
      window.removeEventListener("resize", onResize)
      ro?.disconnect()
    }
  })

  const handleDownloadCv = async () => {
    if (downloadingCv()) return
    setDownloadingCv(true)
    try {
      await generateCV(locale(), props.portfolio)
    } finally {
      setDownloadingCv(false)
    }
  }

  return (
    <header
      class={[
        "fixed top-0 right-0 left-0 z-40 transition-all duration-300",
        isHome() && "page-enter-nav",
        scrolled() ? "bg-ink-950/80 backdrop-blur-xl" : "bg-transparent",
      ]}
    >
      <div class="container-x flex h-16 items-center justify-between gap-4 sm:h-20">
        <Link
          href="/"
          class="group flex items-center gap-2.5 text-sm font-semibold tracking-tight text-white"
        >
          <span
            class="relative grid h-9 w-9 shrink-0 place-items-center"
            aria-hidden="true"
          >
            <span
              class={[
                "to-cyan-neon font-display text-ink-950 shadow-glow absolute inset-0 grid place-items-center rounded-xl bg-gradient-to-br from-accent text-xs font-extrabold ring-1 ring-white/10 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none",
                showBrandPhoto()
                  ? "pointer-events-none scale-90 opacity-0"
                  : "scale-100 opacity-100 group-hover:scale-105",
              ]}
            >
              {brandInitials()}
            </span>
            <img
              src={brandAvatar()}
              alt=""
              width={36}
              height={36}
              class={[
                "absolute inset-0 h-full w-full rounded-xl object-cover ring-1 ring-white/10 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none",
                showBrandPhoto()
                  ? "scale-100 opacity-100 group-hover:scale-105"
                  : "pointer-events-none scale-90 opacity-0",
              ]}
            />
          </span>
          <span class="font-display hidden text-base sm:inline">
            {props.portfolio?.profile.name ?? "Dedy Priyatna"}
          </span>
        </Link>

        <nav class="hidden lg:flex" aria-label="Primary">
          <div
            ref={(el) => {
              navLinksWrapRef = el
            }}
            class="relative flex items-center gap-1 pb-0.5"
          >
            <For each={navLinks()}>
              {(item) => (
                <Link
                  href={item.href}
                  data-nav-id={item.id}
                  class={[
                    "relative z-[1] px-3.5 py-2 text-sm transition-colors duration-300",
                    isHome() && activeSection() === item.id
                      ? "text-white"
                      : "text-white/65 hover:text-white",
                  ]}
                >
                  <span data-nav-label>{item.label}</span>
                </Link>
              )}
            </For>
            <Link
              href="/blog"
              data-nav-id="blog"
              class={[
                "relative z-[1] px-3.5 py-2 text-sm transition-colors duration-300",
                isBlog()
                  ? "text-white"
                  : "text-white/65 hover:text-white",
              ]}
            >
              <span data-nav-label>{dict().nav.blog}</span>
            </Link>
            <Link
              href="/games"
              data-nav-id="games"
              class={[
                "relative z-[1] px-3.5 py-2 text-sm transition-colors duration-300 text-white/65 hover:text-white",
              ]}
            >
              <span data-nav-label>Games</span>
            </Link>
            <span
              class="bg-accent pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full transition-[left,width,opacity] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none"
              style={{
                left: `${navIndicator().left}px`,
                width: `${navIndicator().width}px`,
                opacity: navIndicator().visible ? 1 : 0,
              }}
              aria-hidden="true"
            />
          </div>
        </nav>

        <div class="hidden items-center gap-2 lg:flex">
          <Show when={props.onOpenCommand}>
            <button
              type="button"
              onClick={() => props.onOpenCommand?.()}
              class="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/70 transition hover:border-white/25 hover:text-white"
              title={dict().nav.commandPalette}
            >
              <CommandIcon size={13} />
              <span class="font-mono text-[11px]">⌘K</span>
            </button>
          </Show>

          <button
            type="button"
            onClick={toggleLocale}
            class="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 font-mono text-xs font-medium text-white/80 transition hover:border-white/25 hover:text-white"
            title={dict().nav.languageLabel}
          >
            {locale().toUpperCase()}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            class="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/75 transition hover:border-white/25 hover:text-white"
            title={dict().nav.themeLabel}
            aria-label={dict().nav.themeLabel}
          >
            {theme() === "dark" ? (
              <SunIcon size={15} />
            ) : (
              <MoonIcon size={15} />
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadCv}
            disabled={downloadingCv()}
            class="inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-accent/60 hover:bg-accent/25 disabled:opacity-60"
          >
            <DownloadIcon size={13} />
            {downloadingCv() ? dict().nav.generating : dict().nav.downloadCV}
          </button>
        </div>

        <div class="flex items-center gap-2 lg:hidden">
          <Show when={props.onOpenCommand}>
            <button
              type="button"
              onClick={() => props.onOpenCommand?.()}
              class="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/70 transition hover:border-white/25 hover:text-white"
              title={dict().nav.commandPalette}
            >
              <CommandIcon size={13} />
              <span class="font-mono text-[11px]">⌘K</span>
            </button>
          </Show>

          <button
            type="button"
            onClick={toggleLocale}
            class="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-xs text-white/80"
          >
            {locale().toUpperCase()}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            class="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/80"
            aria-label={dict().nav.themeLabel}
          >
            {theme() === "dark" ? (
              <SunIcon size={15} />
            ) : (
              <MoonIcon size={15} />
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadCv}
            disabled={downloadingCv()}
            class="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-accent/35 bg-accent/15 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-accent/60 hover:bg-accent/25 disabled:opacity-60"
          >
            <DownloadIcon size={13} />
            {downloadingCv() ? dict().nav.generating : dict().nav.downloadCV}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            class="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-white"
            aria-label={dict().nav.toggleMenu}
          >
            {mobileOpen() ? <CloseIcon size={18} /> : <MenuIcon size={18} />}
          </button>
        </div>
      </div>

      <Show when={mobileOpen()}>
        <div class="bg-ink-950/95 border-b border-white/10 px-5 py-4 backdrop-blur-xl lg:hidden">
          <div class="flex flex-col gap-1">
            <For each={navLinks()}>
              {(item) => (
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  class="rounded-xl px-3 py-2 text-sm text-white/80 hover:bg-white/[0.06] hover:text-white"
                >
                  {item.label}
                </Link>
              )}
            </For>
            <Link
              href="/blog"
              onClick={() => setMobileOpen(false)}
              class="rounded-xl px-3 py-2 text-sm text-white/80 hover:bg-white/[0.06] hover:text-white"
            >
              {dict().nav.blog}
            </Link>
            <Link
              href="/games"
              onClick={() => setMobileOpen(false)}
              class="rounded-xl px-3 py-2 text-sm text-white/80 hover:bg-white/[0.06] hover:text-white"
            >
              Games & Arcade
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              class="rounded-xl px-3 py-2 text-sm text-white/80 hover:bg-white/[0.06] hover:text-white"
            >
              {dict().contact.leaveMessage}
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                void handleDownloadCv()
              }}
              class="to-cyan-neon text-ink-950 mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-accent px-4 py-2.5 text-sm font-semibold"
            >
              <DownloadIcon size={14} />
              {downloadingCv() ? dict().nav.generating : dict().nav.downloadCV}
            </button>
          </div>
        </div>
      </Show>
    </header>
  )
}
