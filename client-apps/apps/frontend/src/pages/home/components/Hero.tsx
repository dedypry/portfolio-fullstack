import { For, Show } from "solid-js"
import { Link, type ProfileView } from "@repo/libs"
import { DEFAULT_PROFILE_AVATAR, resolveProfileAvatarUrl } from "@repo/utils"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import { ArrowRightIcon, ArrowUpRightIcon } from "../../../components/Icons.tsx"
import { TypingHeadline } from "../../../components/TypingHeadline.tsx"

interface HeroProps {
  profile: ProfileView
}

export function Hero(props: HeroProps) {
  const { dict } = useFrontendI18n()
  const avatarSrc = () => resolveProfileAvatarUrl(props.profile.avatarUrl)

  return (
    <section class="relative overflow-hidden pt-28 pb-6 sm:pt-32 sm:pb-8">
      <div class="grid-bg pointer-events-none absolute inset-0 opacity-45" />
      <div class="hero-glow-orb pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-accent/20 blur-3xl" />

      <div class="container-x relative">
        <div class="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div
              class="hero-status-open page-enter inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300"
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

            <h1 class="font-display mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:leading-[1.06]">
              <TypingHeadline
                line1={props.profile.headlineLine1}
                highlight={props.profile.headlineHighlight}
                startDelay={300}
                speed={36}
              />
            </h1>

            <p
              class="text-body page-enter mt-6 max-w-2xl text-base leading-relaxed sm:text-lg"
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
                <ArrowRightIcon size={16} class="btn-icon" />
              </Link>
              <Link href="/#projects" class="btn-ghost">
                {dict().hero.seeWork}
                <ArrowUpRightIcon size={16} class="btn-icon" />
              </Link>
            </div>

            <div
              id="hero-brand-anchor"
              class="page-enter mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4"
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
            <div class="glass shadow-glow relative overflow-hidden rounded-3xl p-4">
              <div class="bg-ink-900 relative aspect-[4/4.3] overflow-hidden rounded-2xl">
                <img
                  src={avatarSrc()}
                  alt={props.profile.name}
                  onError={(e) => {
                    if (e.currentTarget.src !== DEFAULT_PROFILE_AVATAR) {
                      e.currentTarget.src = DEFAULT_PROFILE_AVATAR
                    }
                  }}
                  class="h-full w-full object-cover object-top"
                />
                <div class="from-ink-950/90 pointer-events-none absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
                <div class="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-3">
                  <div>
                    <div class="text-cyan-neon font-mono text-[10px] tracking-[0.18em] uppercase">
                      {dict().hero.portraitNowLabel}
                    </div>
                    <div class="mt-0.5 text-sm font-semibold text-white">
                      {dict().hero.portraitNowValue}
                    </div>
                  </div>
                  <Show when={props.profile.available}>
                    <span class="availability-pill px-2.5 py-1">OPEN</span>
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
