import { For, Show } from "solid-js"
import { Link, type ProfileView } from "@repo/libs"
import { resolveProfileAvatarUrl } from "@repo/utils"
import { useFrontendI18n } from "../i18n/context.tsx"
import { ArrowUpRightIcon, MailIcon } from "./Icons.tsx"
import { FooterNewsletter } from "./FooterNewsletter.tsx"

interface FooterProps {
  profile?: ProfileView | null
  /** @deprecated use profile.name */
  name?: string
  /** Less space above the footer (e.g. after blog pagination). */
  tightTop?: boolean
}

function FooterLink(props: { href: string; label: string; external?: boolean }) {
  return (
    <li>
      <Link
        href={props.href}
        class="group inline-flex items-center gap-1 text-sm text-white/60 transition hover:text-white"
        {...(props.external
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
      >
        <span>{props.label}</span>
        <Show when={props.external}>
          <ArrowUpRightIcon
            size={12}
            class="opacity-50 transition group-hover:opacity-100"
          />
        </Show>
      </Link>
    </li>
  )
}

export function Footer(props: FooterProps) {
  const { dict, locale } = useFrontendI18n()
  const year = new Date().getFullYear()
  const displayName = () => props.profile?.name ?? props.name ?? "Dedy Priyatna"
  const avatarSrc = () =>
    resolveProfileAvatarUrl(props.profile?.avatarUrl ?? undefined)
  const initials = () =>
    props.profile?.initials ??
    displayName()
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase()

  const exploreLinks = () => [
    { href: "/#about", label: dict().nav.about },
    { href: "/#experience", label: dict().nav.experience },
    { href: "/#projects", label: dict().nav.projects },
    { href: "/#skills", label: dict().nav.skills },
    { href: "/contact", label: dict().nav.contact },
  ]

  const blogLinks = () => [{ href: "/blog", label: dict().footer.blogAll }]

  const stackBadges = ["SolidJS", "Elysia", "TypeScript", "Tailwind", "PostgreSQL"]

  return (
    <footer
      id="site-footer"
      class={[
        "relative overflow-hidden border-t border-white/[0.08]",
        props.tightTop ? "mt-8" : "mt-20",
      ]}
      data-aos="fade-up"
    >
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -top-40 left-1/2 h-80 w-[42rem] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-3xl"
      />
      <div
        aria-hidden="true"
        class="pointer-events-none absolute right-0 bottom-0 h-64 w-64 translate-x-1/3 translate-y-1/3 rounded-full bg-fuchsia-500/[0.06] blur-3xl"
      />

      <div class="container-x relative py-14 sm:py-16 lg:py-20">
        <div class="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div class="space-y-5 lg:col-span-4">
            <Link
              href="/"
              class="inline-flex items-center gap-3 text-white transition hover:text-accent-soft"
              aria-label={`${displayName()} home`}
            >
              <Show
                when={props.profile?.avatarUrl}
                fallback={
                  <span class="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm font-bold text-white shadow-lg shadow-indigo-950/30">
                    {initials()}
                  </span>
                }
              >
                <img
                  src={avatarSrc()}
                  alt=""
                  class="h-11 w-11 rounded-xl border border-white/10 object-cover"
                />
              </Show>
              <span class="font-display text-lg font-semibold tracking-tight">
                {displayName()}
              </span>
            </Link>
            <p class="max-w-sm text-sm leading-relaxed text-white/55">
              {props.profile?.tagline ?? dict().footer.taglineFallback}
            </p>
            <Show when={props.profile}>
              {(p) => (
                <div class="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${p().email}`}
                    class="chip hover:border-white/25 inline-flex items-center gap-1.5"
                  >
                    <MailIcon size={13} />
                    {p().email}
                  </a>
                  <a
                    href={p().linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="chip hover:border-white/25"
                  >
                    LinkedIn
                  </a>
                  <a
                    href={p().github}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="chip hover:border-white/25"
                  >
                    GitHub
                  </a>
                </div>
              )}
            </Show>
            <span class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-xs text-white/60">
              <span class="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)]" />
              {dict().footer.location}
            </span>
          </div>

          <div class="grid gap-10 sm:grid-cols-2 lg:col-span-4">
            <div>
              <h2 class="text-xs font-semibold tracking-[0.22em] text-white/40 uppercase">
                {dict().footer.explore}
              </h2>
              <ul class="mt-4 space-y-2.5">
                <For each={exploreLinks()}>
                  {(item) => (
                    <FooterLink href={item.href} label={item.label} />
                  )}
                </For>
              </ul>
            </div>
            <div>
              <h2 class="text-xs font-semibold tracking-[0.22em] text-white/40 uppercase">
                {dict().footer.blogSection}
              </h2>
              <ul class="mt-4 space-y-2.5">
                <For each={blogLinks()}>
                  {(item) => <FooterLink href={item.href} label={item.label} />}
                </For>
              </ul>
            </div>
          </div>

          <div class="glass rounded-2xl border-white/10 p-5 sm:p-6 lg:col-span-4">
            <h2 class="font-display text-lg font-semibold text-white">
              {dict().footer.newsletterTitle}
            </h2>
            <p class="mt-1 text-xs text-accent-soft/80">
              {dict().footer.newsletterKicker}
            </p>
            <div class="mt-4">
              <FooterNewsletter />
            </div>
          </div>
        </div>

        <div class="mt-12 flex flex-wrap items-center gap-2">
          <For each={stackBadges}>
            {(badge) => (
              <span class="rounded-full border border-white/8 bg-white/[0.03] px-2.5 py-1 text-[10px] tracking-wide text-white/45 uppercase">
                {badge}
              </span>
            )}
          </For>
        </div>

        <div class="mt-10 flex flex-col gap-4 border-t border-white/[0.08] pt-6 text-[11px] text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {displayName()}. {dict().footer.rights}
          </p>
          <div class="flex items-center gap-4 text-white/50">
            <Link href="/policy" class="hover:text-cyan-300 transition">
              {locale() === "id" ? "Kebijakan Privasi" : "Privacy Policy"}
            </Link>
            <span>•</span>
            <Link href="/terms" class="hover:text-cyan-300 transition">
              {locale() === "id" ? "Syarat & Ketentuan" : "Terms of Service"}
            </Link>
          </div>
          <p class="text-white/35">{dict().footer.crafted}</p>
        </div>
      </div>
    </footer>
  )
}