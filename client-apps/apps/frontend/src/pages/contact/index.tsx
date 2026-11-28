import { Show, createSignal } from "solid-js"
import * as v from "valibot"
import {
  Link,
  createForm,
  reset,
  valiForm,
  type PortfolioResponse,
  type SubmitHandler,
} from "@repo/libs"
import { Alert, AlertDescription, TextArea, TextInput } from "@repo/ui"
import { Footer } from "../../components/Footer.tsx"
import {
  ArrowLeftIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
} from "../../components/Icons.tsx"
import { Navigation } from "../../components/Navigation.tsx"
import { useFrontendI18n } from "../../i18n/context.tsx"
import { submitContactMessage } from "../../lib/api.ts"

interface ContactPageProps {
  portfolio?: PortfolioResponse | null
  onOpenCommand: () => void
}

const ContactSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.nonEmpty("Name is required")),
  email: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Email is required"),
    v.email("Invalid email address")
  ),
  subject: v.string(),
  body: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(5, "Message must be at least 5 characters")
  ),
  website: v.string(),
})

type ContactFormValues = v.InferInput<typeof ContactSchema>

export function ContactPage(props: ContactPageProps) {
  const { dict } = useFrontendI18n()

  const [sent, setSent] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  const [contactForm, { Form, Field }] = createForm<ContactFormValues>({
    initialValues: {
      name: "",
      email: "",
      subject: "",
      body: "",
      website: "",
    },
    validate: valiForm(ContactSchema),
  })

  const handleSubmit: SubmitHandler<ContactFormValues> = async (values) => {
    setError(null)
    try {
      await submitContactMessage({
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim() || undefined,
        body: values.body.trim(),
        website: values.website,
      })
      setSent(true)
      reset(contactForm)
    } catch (err) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error ?? dict().message.failed
      setError(msg)
    }
  }

  return (
    <div class="relative min-h-screen overflow-x-hidden">
      <Navigation
        portfolio={props.portfolio}
        onOpenCommand={props.onOpenCommand}
      />

      <main class="container-x pt-32 pb-24 sm:pt-36">
        <div class="mx-auto max-w-4xl">
          <Link
            href="/#contact"
            class="group mb-8 inline-flex items-center gap-2 text-sm text-white/55 transition hover:text-white"
          >
            <ArrowLeftIcon
              size={14}
              class="transition group-hover:-translate-x-0.5"
            />
            {dict().contact.eyebrow}
          </Link>

          <header class="max-w-2xl">
            <span class="font-mono text-xs tracking-[0.22em] text-accent-soft uppercase">
              {dict().message.eyebrow}
            </span>
            <h1 class="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              {dict().message.title}
            </h1>
            <p class="mt-4 text-lg text-white/70">
              {dict().message.description}
            </p>
          </header>

          <div class="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <Show
              when={!sent()}
              fallback={
                <div class="glass rounded-3xl p-8">
                  <h2 class="font-display text-2xl font-bold text-white">
                    {dict().message.successTitle}
                  </h2>
                  <p class="mt-2 text-sm text-white/70">
                    {dict().message.successBody}
                  </p>
                  <div class="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setSent(false)}
                      class="btn-primary"
                    >
                      {dict().message.sendAnother}
                    </button>
                    <Link href="/" class="btn-ghost">
                      {dict().message.backHome}
                    </Link>
                  </div>
                </div>
              }
            >
              <Form
                onSubmit={handleSubmit}
                class="glass space-y-4 rounded-3xl p-6 sm:p-8"
              >
                <Field name="website">
                  {(field, fieldProps) => (
                    <div class="hidden" aria-hidden="true">
                      <label>
                        Website
                        <input
                          {...fieldProps}
                          type="text"
                          tabindex={-1}
                          autocomplete="off"
                          value={field.value}
                        />
                      </label>
                    </div>
                  )}
                </Field>

                <div class="grid gap-4 sm:grid-cols-2">
                  <Field name="name">
                    {(field, fieldProps) => (
                      <TextInput
                        {...fieldProps}
                        label={dict().message.nameLabel}
                        required
                        value={field.value}
                        isInvalid={Boolean(field.error)}
                        errorMessage={field.error}
                        placeholder={dict().message.namePlaceholder}
                        inputClass="bg-white/[0.04] border-white/10 focus:border-accent"
                      />
                    )}
                  </Field>
                  <Field name="email">
                    {(field, fieldProps) => (
                      <TextInput
                        {...fieldProps}
                        label={dict().message.emailLabel}
                        type="email"
                        required
                        value={field.value}
                        isInvalid={Boolean(field.error)}
                        errorMessage={field.error}
                        placeholder={dict().message.emailPlaceholder}
                        inputClass="bg-white/[0.04] border-white/10 focus:border-accent"
                      />
                    )}
                  </Field>
                </div>

                <Field name="subject">
                  {(field, fieldProps) => (
                    <TextInput
                      {...fieldProps}
                      label={dict().message.subjectLabel}
                      value={field.value}
                      isInvalid={Boolean(field.error)}
                      errorMessage={field.error}
                      placeholder={dict().message.subjectPlaceholder}
                      inputClass="bg-white/[0.04] border-white/10 focus:border-accent"
                    />
                  )}
                </Field>

                <Field name="body">
                  {(field, fieldProps) => (
                    <TextArea
                      {...fieldProps}
                      label={dict().message.bodyLabel}
                      required
                      minlength={5}
                      rows={5}
                      value={field.value}
                      isInvalid={Boolean(field.error)}
                      errorMessage={field.error}
                      placeholder={dict().message.bodyPlaceholder}
                      textareaClass="bg-white/[0.04] border-white/10 focus:border-accent"
                    />
                  )}
                </Field>

                <Show when={error()}>
                  {(err) => (
                    <Alert variant="destructive">
                      <AlertDescription class="text-xs">
                        {err()}
                      </AlertDescription>
                    </Alert>
                  )}
                </Show>

                <button
                  type="submit"
                  disabled={contactForm.submitting}
                  class="btn-primary w-full sm:w-auto disabled:opacity-60"
                >
                  {contactForm.submitting
                    ? dict().message.submitting
                    : dict().message.submit}
                </button>

                <p class="text-xs text-white/45">
                  {dict().message.privacyNote}
                </p>
              </Form>
            </Show>

            <aside class="space-y-4">
              <div class="glass rounded-3xl p-6">
                <h2 class="text-sm font-semibold tracking-wider text-white/55 uppercase">
                  {dict().contact.cardTitle}
                </h2>
                <p class="mt-2 text-sm text-white/70">
                  {dict().contact.cardDescription}
                </p>

                <div class="mt-5 grid gap-3 text-sm">
                  <a
                    href={`mailto:${props.portfolio?.profile.email ?? "dedypry@gmail.com"}`}
                    class="flex items-center gap-3 text-white/85 hover:text-white"
                  >
                    <MailIcon size={15} class="text-accent-soft" />
                    <span class="break-all">
                      {props.portfolio?.profile.email ?? "dedypry@gmail.com"}
                    </span>
                  </a>
                  <a
                    href={`tel:${(props.portfolio?.profile.phone ?? "+62 812-8614-1441").replace(/[^+\d]/g, "")}`}
                    class="flex items-center gap-3 text-white/85 hover:text-white"
                  >
                    <PhoneIcon size={15} class="text-accent-soft" />
                    <span>
                      {props.portfolio?.profile.phone ?? "+62 812-8614-1441"}
                    </span>
                  </a>
                  <div class="flex items-center gap-3 text-white/85">
                    <MapPinIcon size={15} class="text-accent-soft" />
                    <span>
                      {props.portfolio?.profile.location ??
                        "Green Ville Citra Maja City, Indonesia"}
                    </span>
                  </div>
                </div>
              </div>

              <div class="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-sm text-emerald-200/90">
                <span class="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-400 align-middle" />
                {dict().contact.statusOpen}
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer name={props.portfolio?.profile.name} />
    </div>
  )
}
