import { Show, createSignal } from "solid-js"
import * as v from "valibot"
import { Button, TextInput, errorNotify, notify } from "@repo/ui"
import { useFrontendI18n } from "../i18n/context.tsx"
import { subscribeNewsletter } from "../lib/api.ts"

const Schema = v.object({
  email: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Email is required"),
    v.email("Invalid email")
  ),
})

export function FooterNewsletter() {
  const { locale, dict } = useFrontendI18n()
  const [email, setEmail] = createSignal("")
  const [submitting, setSubmitting] = createSignal(false)
  const [honeypot, setHoneypot] = createSignal("")

  const handleSubmit = async (e: Event) => {
    e.preventDefault()
    const parsed = v.safeParse(Schema, { email: email() })
    if (!parsed.success) {
      errorNotify(parsed.issues[0]?.message ?? "Invalid email")
      return
    }

    setSubmitting(true)
    try {
      const res = await subscribeNewsletter({
        email: parsed.output.email,
        locale: locale(),
        website: honeypot(),
      })
      notify(res.message)
      setEmail("")
    } catch (err) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? dict().footer.subscribeError
      errorNotify(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form class="space-y-3" onSubmit={(e) => void handleSubmit(e)}>
      <p class="text-sm leading-relaxed text-white/55">
        {dict().footer.newsletterBlurb}
      </p>
      <div class="flex flex-col gap-2 sm:flex-row sm:items-start">
        <TextInput
          type="email"
          name="newsletter-email"
          autocomplete="email"
          required
          value={email()}
          onInput={(e) => setEmail(e.currentTarget.value)}
          placeholder={dict().footer.newsletterPlaceholder}
          inputClass="bg-white/[0.05] border-white/12 focus:border-accent min-h-11"
          class="min-w-0 flex-1"
        />
        <Button
          type="submit"
          variant="gradient"
          class="shrink-0 min-h-11 px-5"
          disabled={submitting()}
        >
          {submitting() ? dict().footer.subscribing : dict().footer.subscribe}
        </Button>
      </div>
      <input
        type="text"
        name="website"
        tabindex="-1"
        autocomplete="off"
        class="pointer-events-none absolute h-0 w-0 opacity-0"
        value={honeypot()}
        onInput={(e) => setHoneypot(e.currentTarget.value)}
        aria-hidden="true"
      />
      <p class="text-[11px] leading-relaxed text-white/35">
        {dict().footer.newsletterFinePrint}
      </p>
      <Show when={submitting()}>
        <span class="sr-only">{dict().footer.subscribing}</span>
      </Show>
    </form>
  )
}