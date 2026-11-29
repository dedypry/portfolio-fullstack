import { Show, createEffect, createSignal, onSettled } from "solid-js"
import * as v from "valibot"
import {
  createForm,
  setValue,
  setValues,
  valiForm,
  type AdminProfile,
  type Language,
  type SubmitHandler,
} from "@repo/libs"
import {
  Alert,
  AlertDescription,
  Button,
  Skeleton,
  Switch,
  TextArea,
  TextInput,
} from "@repo/ui"
import {
  AiAssistBar,
  FormCard,
  FormField,
  LocaleTabs,
} from "../../components/FormPrimitives.tsx"
import { UserIcon } from "../../components/Icons.tsx"
import { getErrorMessage, saveAdminProfile } from "../../lib/api.ts"
import { useProfileContext } from "./context.tsx"

const ProfileTxSchema = v.object({
  role: v.pipe(v.string(), v.trim(), v.nonEmpty("Role headline is required")),
  tagline: v.pipe(v.string(), v.trim(), v.nonEmpty("Tagline is required")),
  description: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("About description is required")
  ),
  headlineLine1: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Headline line 1 is required")
  ),
  headlineHighlight: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Headline highlight is required")
  ),
})

const ProfileSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.nonEmpty("Full name is required")),
  initials: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Initials are required"),
    v.maxLength(4, "Maximum 4 characters")
  ),
  email: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Email is required"),
    v.email("Invalid email address")
  ),
  phone: v.pipe(v.string(), v.trim(), v.nonEmpty("Phone is required")),
  location: v.pipe(v.string(), v.trim(), v.nonEmpty("Location is required")),
  linkedin: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("LinkedIn URL is required")
  ),
  github: v.pipe(v.string(), v.trim(), v.nonEmpty("GitHub URL is required")),
  avatarUrl: v.string(),
  coverUrl: v.string(),
  available: v.boolean(),
  translations: v.object({
    en: ProfileTxSchema,
    id: ProfileTxSchema,
  }),
})

type ProfileFormValues = v.InferInput<typeof ProfileSchema>

const emptyProfile = (): ProfileFormValues => ({
  name: "",
  initials: "DP",
  email: "",
  phone: "",
  location: "",
  linkedin: "",
  github: "",
  avatarUrl: "",
  coverUrl: "",
  available: true,
  translations: {
    en: {
      role: "",
      tagline: "",
      description: "",
      headlineLine1: "",
      headlineHighlight: "",
    },
    id: {
      role: "",
      tagline: "",
      description: "",
      headlineLine1: "",
      headlineHighlight: "",
    },
  },
})

export function ProfileAboutPage() {
  const { profile, loading, refresh, setHeaderLang } = useProfileContext()
  const [savedMsg, setSavedMsg] = createSignal<string | null>(null)
  const [formError, setFormError] = createSignal<string | null>(null)
  const [lang, setLang] = createSignal<Language>("en")

  const [profileForm, { Form, Field }] = createForm<ProfileFormValues>({
    initialValues: emptyProfile(),
    validate: valiForm(ProfileSchema),
  })

  const applyProfileToForm = (prof: AdminProfile) => {
    const base = emptyProfile()
    setValues(profileForm, {
      name: prof.name ?? "",
      initials: prof.initials ?? base.initials,
      email: prof.email ?? "",
      phone: prof.phone ?? "",
      location: prof.location ?? "",
      linkedin: prof.linkedin ?? "",
      github: prof.github ?? "",
      avatarUrl: prof.avatarUrl ?? "",
      coverUrl: prof.coverUrl ?? "",
      available: prof.available ?? true,
      translations: prof.translations ?? base.translations,
    })
  }

  onSettled(() => {
    const prof = profile()
    if (prof) applyProfileToForm(prof)
  })

  createEffect(
    () => profile(),
    (prof) => {
      if (!prof || profileForm.dirty) return
      applyProfileToForm(prof)
    }
  )

  const handleSubmit: SubmitHandler<ProfileFormValues> = async (values) => {
    setFormError(null)
    setSavedMsg(null)
    try {
      await saveAdminProfile({
        name: values.name.trim(),
        initials: values.initials.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        location: values.location.trim(),
        linkedin: values.linkedin.trim(),
        github: values.github.trim(),
        avatarUrl: values.avatarUrl.trim(),
        coverUrl: values.coverUrl.trim(),
        available: values.available,
        translations: values.translations,
      })
      setSavedMsg("Profile saved.")
      await refresh()
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save profile"))
    }
  }

  const otherLang = (): Language => (lang() === "en" ? "id" : "en")
  const hasOtherLangErrors = () => {
    const prefix = `translations.${otherLang()}.`
    return Object.keys(profileForm.errors).some((k) => k.startsWith(prefix))
  }

  const setLocale = (next: Language) => {
    setLang(next)
    setHeaderLang(next)
  }

  return (
    <Show
      when={!loading()}
      fallback={<Skeleton class="h-64 w-full rounded-xl" />}
    >
      <Form onSubmit={handleSubmit} class="space-y-4">
        <FormCard
          dense
          title="About"
          description="Identity shown on your public portfolio."
        >
          <div class="mb-2 flex items-center gap-2 text-sm text-slate-400">
            <UserIcon size={16} />
            <span>Basic profile details</span>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <Field name="name">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label="Full name"
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              )}
            </Field>
            <Field name="initials">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label="Initials (max 4)"
                  required
                  maxlength={4}
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              )}
            </Field>
            <Field name="location">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label="Location"
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              )}
            </Field>
            <Field name="available">
              {(field) => (
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                  <span class="text-xs font-medium text-slate-300">
                    Availability status
                  </span>
                  <div class="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                    <Switch
                      checked={field.value}
                      onChange={(checked) =>
                        setValue(profileForm, "available", checked)
                      }
                      label="Open to new opportunities"
                    />
                  </div>
                </div>
              )}
            </Field>
          </div>
        </FormCard>

        <FormCard
          dense
          title="Contacts"
          description="How visitors and recruiters reach you."
        >
          <div class="grid gap-3 sm:grid-cols-2">
            <Field name="email">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label="Email"
                  type="email"
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              )}
            </Field>
            <Field name="phone">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label="Phone"
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              )}
            </Field>
            <Field name="linkedin">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label="LinkedIn URL"
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              )}
            </Field>
            <Field name="github">
              {(field, fieldProps) => (
                <TextInput
                  {...fieldProps}
                  label="GitHub URL"
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              )}
            </Field>
          </div>
        </FormCard>

        <FormCard
          dense
          title="Portfolio copy"
          description="Localized hero and about text for the landing page."
          actions={<LocaleTabs active={lang()} onChange={setLocale} />}
        >
          <Show when={hasOtherLangErrors()}>
            <Alert variant="warning">
              <AlertDescription class="text-xs">
                Please check required fields in {otherLang().toUpperCase()} tab
                as well.
              </AlertDescription>
            </Alert>
          </Show>

          <Field name={`translations.${lang()}.role`}>
            {(field, fieldProps) => (
              <FormField
                label="Role headline"
                actions={
                  <AiAssistBar
                    fieldType="profile.role"
                    lang={lang()}
                    value={field.value}
                    otherValue={
                      profileForm.values.translations[otherLang()].role
                    }
                    context={() => ({ name: profileForm.values.name })}
                    onResult={(res) =>
                      setValue(profileForm, `translations.${lang()}.role`, res)
                    }
                  />
                }
              >
                <TextInput
                  {...fieldProps}
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              </FormField>
            )}
          </Field>

          <div class="grid gap-3 sm:grid-cols-2">
            <Field name={`translations.${lang()}.headlineLine1`}>
              {(field, fieldProps) => (
                <FormField
                  label="Hero headline line 1"
                  actions={
                    <AiAssistBar
                      fieldType="profile.headlineLine"
                      lang={lang()}
                      value={field.value}
                      otherValue={
                        profileForm.values.translations[otherLang()]
                          .headlineLine1
                      }
                      onResult={(res) =>
                        setValue(
                          profileForm,
                          `translations.${lang()}.headlineLine1`,
                          res
                        )
                      }
                    />
                  }
                >
                  <TextInput
                    {...fieldProps}
                    required
                    value={field.value}
                    isInvalid={Boolean(field.error)}
                    errorMessage={field.error}
                  />
                </FormField>
              )}
            </Field>

            <Field name={`translations.${lang()}.headlineHighlight`}>
              {(field, fieldProps) => (
                <FormField
                  label="Hero headline highlight"
                  actions={
                    <AiAssistBar
                      fieldType="profile.headlineHighlight"
                      lang={lang()}
                      value={field.value}
                      otherValue={
                        profileForm.values.translations[otherLang()]
                          .headlineHighlight
                      }
                      onResult={(res) =>
                        setValue(
                          profileForm,
                          `translations.${lang()}.headlineHighlight`,
                          res
                        )
                      }
                    />
                  }
                >
                  <TextInput
                    {...fieldProps}
                    required
                    value={field.value}
                    isInvalid={Boolean(field.error)}
                    errorMessage={field.error}
                  />
                </FormField>
              )}
            </Field>
          </div>

          <Field name={`translations.${lang()}.tagline`}>
            {(field, fieldProps) => (
              <FormField
                label="Tagline"
                actions={
                  <AiAssistBar
                    fieldType="profile.tagline"
                    lang={lang()}
                    value={field.value}
                    otherValue={
                      profileForm.values.translations[otherLang()].tagline
                    }
                    context={() => ({
                      role: profileForm.values.translations[lang()].role,
                    })}
                    onResult={(res) =>
                      setValue(
                        profileForm,
                        `translations.${lang()}.tagline`,
                        res
                      )
                    }
                  />
                }
              >
                <TextArea
                  {...fieldProps}
                  rows={2}
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              </FormField>
            )}
          </Field>

          <Field name={`translations.${lang()}.description`}>
            {(field, fieldProps) => (
              <FormField
                label="About description"
                actions={
                  <AiAssistBar
                    fieldType="profile.description"
                    lang={lang()}
                    value={field.value}
                    otherValue={
                      profileForm.values.translations[otherLang()].description
                    }
                    context={() => ({
                      role: profileForm.values.translations[lang()].role,
                      tagline: profileForm.values.translations[lang()].tagline,
                    })}
                    onResult={(res) =>
                      setValue(
                        profileForm,
                        `translations.${lang()}.description`,
                        res
                      )
                    }
                  />
                }
              >
                <TextArea
                  {...fieldProps}
                  rows={4}
                  required
                  value={field.value}
                  isInvalid={Boolean(field.error)}
                  errorMessage={field.error}
                />
              </FormField>
            )}
          </Field>
        </FormCard>

        <Show when={formError()}>
          {(err) => (
            <Alert variant="destructive">
              <AlertDescription>{err()}</AlertDescription>
            </Alert>
          )}
        </Show>
        <Show when={savedMsg()}>
          {(msg) => (
            <Alert variant="success">
              <AlertDescription>{msg()}</AlertDescription>
            </Alert>
          )}
        </Show>

        <div class="flex justify-end border-t border-white/10 pt-4">
          <Button
            type="submit"
            variant="gradient"
            size="lg"
            disabled={profileForm.submitting}
            class="h-10 w-full rounded-xl sm:w-auto sm:min-w-[10rem] sm:px-8"
          >
            {profileForm.submitting ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </Form>
    </Show>
  )
}
