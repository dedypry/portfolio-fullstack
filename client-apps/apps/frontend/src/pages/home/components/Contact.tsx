import { Show } from "solid-js"
import { Link, type ProfileView } from "@repo/libs"
import { useFrontendI18n } from "../../../i18n/context.tsx"
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
} from "../../../components/Icons.tsx"

interface ContactProps {
  profile: ProfileView
}

export function Contact(props: ContactProps) {
  const { dict } = useFrontendI18n()

  return (
    <section id="contact" class="scroll-mt-24 py-20 sm:py-28">
      <div class="container-x">
        <div class="max-w-3xl" data-aos="fade-up">
          <span class="section-eyebrow">{dict().contact.eyebrow}</span>
          <h2 class="section-title text-white">{dict().contact.title}</h2>
          <p class="mt-4 text-base leading-relaxed text-white/70">
            {dict().contact.description}
          </p>
        </div>

        <div class="mt-10 grid gap-6 lg:grid-cols-2">
          <div
            data-aos="fade-right"
            data-aos-delay="80"
            class="glass rounded-3xl p-6 sm:p-8"
          >
            <h3 class="font-display text-xl font-bold text-white">
              {dict().contact.cardTitle}
            </h3>
            <p class="mt-2 text-sm text-white/65">
              {dict().contact.cardDescription}
            </p>

            <div class="mt-6 space-y-3 text-sm">
              <a
                href={`mailto:${props.profile.email}`}
                class="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-white/85 transition hover:border-white/25 hover:text-white"
              >
                <MailIcon size={16} class="text-accent-soft" />
                <span class="break-all">{props.profile.email}</span>
              </a>

              <a
                href={`tel:${props.profile.phone.replace(/[^+\d]/g, "")}`}
                class="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-white/85 transition hover:border-white/25 hover:text-white"
              >
                <PhoneIcon size={16} class="text-accent-soft" />
                <span>{props.profile.phone}</span>
              </a>

              <div class="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-white/80">
                <MapPinIcon size={16} class="text-accent-soft" />
                <span>{props.profile.location}</span>
              </div>
            </div>

            <div class="mt-6 flex flex-wrap gap-3">
              <a href={`mailto:${props.profile.email}`} class="btn-primary">
                {dict().contact.emailMe}
                <ArrowUpRightIcon size={16} />
              </a>
              <Link href="/contact" class="btn-ghost">
                {dict().contact.leaveMessage}
                <ArrowRightIcon size={16} />
              </Link>
            </div>
            <p class="mt-3 text-xs text-white/45">
              {dict().contact.leaveMessageHint}
            </p>
          </div>

          <div
            data-aos="fade-left"
            data-aos-delay="140"
            class="flex flex-col justify-between gap-6"
          >
            <div class="glass rounded-3xl p-6 sm:p-8">
              <h3 class="font-display text-xl font-bold text-white">
                {dict().contact.elsewhereTitle}
              </h3>
              <p class="mt-2 text-sm text-white/65">
                {dict().contact.elsewhereDescription}
              </p>

              <div class="mt-6 grid gap-3 sm:grid-cols-2">
                <a
                  href={props.profile.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-sm font-medium text-white/85 transition hover:border-white/25 hover:text-white"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRightIcon size={16} />
                </a>
                <a
                  href={props.profile.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 text-sm font-medium text-white/85 transition hover:border-white/25 hover:text-white"
                >
                  <span>GitHub</span>
                  <ArrowUpRightIcon size={16} />
                </a>
              </div>
            </div>

            <Show when={props.profile.available}>
              <div class="rounded-3xl border border-emerald-400/25 bg-emerald-400/10 p-6 text-sm text-emerald-200">
                <span class="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-400 align-middle" />
                {dict().contact.statusOpen}
              </div>
            </Show>
          </div>
        </div>
      </div>
    </section>
  )
}
