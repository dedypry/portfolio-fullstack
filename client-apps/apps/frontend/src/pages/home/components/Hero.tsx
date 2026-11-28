import { For, Show } from "solid-js"
import { Link, resolveAssetUrl, type ProfileView } from "@repo/libs"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import { ArrowRightIcon, ArrowUpRightIcon } from "../../../components/Icons.tsx"

interface HeroProps {
  profile: ProfileView
}

export function Hero(props: HeroProps) {
  const { dict } = useFrontendI18n()
  const avatarSrc = () => resolveAssetUrl(props.profile.avatarUrl) || "/profile.png"

  return (
    <section class="relative overflow-hidden pt-28 pb-20 sm:pt-36 sm:pb-28">
      <div class="pointer-events-none absolute inset-0 grid-bg opacity-45" />
      <div class="hero-glow-orb pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-accent/20 blur-3xl" />

      <div class="container-x relative">
        <div class="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div
              class="page-enter inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300"
              style={{ "--enter-delay": "80ms" }}
            >
              <span class="relative flex h-2 w-2">
                <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              {props.profile.available
                ? dict().hero.statusOpen
                : dict().hero.statusBusy}
            </div>

            <p
              class="page-enter mt-6 text-sm font-medium text-white/65 sm:text-base"
              style={{ "--enter-delay": "160ms" }}
            >
              {dict().hero.greeting}{" "}
              <span class="font-semibold text-white">{props.profile.name}</span>{" "}
              <span class="text-white/40">·</span>{" "}
              <span class="text-accent-soft">{props.profile.role}</span>
            </p>

            <h1
              class="page-enter mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:leading-[1.06]"
              style={{ "--enter-delay": "240ms" }}
            >
              {props.profile.headlineLine1}{" "}
              <span class="gradient-text">{props.profile.headlineHighlight}</span>
            </h1>

            <p
              class="page-enter mt-6 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg"
              style={{ "--enter-delay": "320ms" }}
            >
              {props.profile.tagline}
            </p>

            <div
              class="page-enter mt-8 flex flex-wrap items-center gap-3"
              style={{ "--enter-delay": "400ms" }}
            >
              <Link href="/contact" class="btn-primary">
                {dict().hero.primaryCta}
                <ArrowRightIcon size={16} />
              </Link>
              <Link href="/#projects" class="btn-ghost">
                {dict().hero.seeWork}
                <ArrowUpRightIcon size={16} />
              </Link>
            </div>

            <div
              class="page-enter mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4"
              style={{ "--enter-delay": "480ms" }}
            >
              <For each={dict().hero.stats}>
                {(stat) => (
                  <div class="glass rounded-2xl p-4">
                    <div class="font-display text-2xl font-bold text-white sm:text-3xl">
                      {stat.value}
                    </div>
                    <div class="mt-1 text-xs text-white/55">{stat.label}</div>
                  </div>
                )}
              </For>
            </div>
          </div>

          <div class="page-enter-right relative mx-auto w-full max-w-sm lg:max-w-md">
            <div class="glass relative overflow-hidden rounded-3xl p-4 shadow-glow">
              <div class="relative aspect-[4/4.3] overflow-hidden rounded-2xl bg-ink-900">
                <img
                  src={avatarSrc()}
                  alt={props.profile.name}
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith("/profile.png")) {
                      e.currentTarget.src = "/profile.png"
                    }
                  }}
                  class="h-full w-full object-cover object-top"
                />
                <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/90 via-transparent to-transparent" />
                <div class="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-3">
                  <div>
                    <div class="font-mono text-[10px] tracking-[0.18em] text-cyan-neon uppercase">
                      {dict().hero.portraitNowLabel}
                    </div>
                    <div class="mt-0.5 text-sm font-semibold text-white">
                      {dict().hero.portraitNowValue}
                    </div>
                  </div>
                  <Show when={props.profile.available}>
                    <span class="rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2.5 py-1 font-mono text-[10px] font-medium text-emerald-300">
                      OPEN
                    </span>
                  </Show>
                </div>
              </div>

              <div class="mt-4 grid grid-cols-2 gap-3">
                <div class="rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <div class="text-[11px] text-white/45">
                    {dict().hero.chipSinceLabel}
                  </div>
                  <div class="mt-0.5 font-mono text-xs font-semibold text-white">
                    {dict().hero.chipSinceValue}
                  </div>
                </div>
                <div class="rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
                  <div class="text-[11px] text-white/45">
                    {dict().hero.chipStackLabel}
                  </div>
                  <div class="mt-0.5 font-mono text-xs font-semibold text-white">
                    {dict().hero.chipStackValue}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
