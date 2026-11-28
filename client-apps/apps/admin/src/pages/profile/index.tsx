import { Show, createSignal, onSettled } from "solid-js"
import * as v from "valibot"
import {
  createForm,
  setValue,
  setValues,
  valiForm,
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
  ImageUpload,
  LocaleTabs,
  PageHeader,
} from "../../components/FormPrimitives.tsx"
import {
  fetchAdminProfile,
  getErrorMessage,
  saveAdminProfile,
} from "../../lib/api.ts"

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
  linkedin: v.pipe(v.string(), v.trim(), v.nonEmpty("LinkedIn URL is required")),
  github: v.pipe(v.string(), v.trim(), v.nonEmpty("GitHub URL is required")),
  avatarUrl: v.string(),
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

export function ProfilePage() {
  const [loading, setLoading] = createSignal(true)
  const [savedMsg, setSavedMsg] = createSignal<string | null>(null)
  const [formError, setFormError] = createSignal<string | null>(null)
  const [lang, setLang] = createSignal<Language>("en")

  const [profileForm, { Form, Field }] = createForm<ProfileFormValues>({
    initialValues: emptyProfile(),
    validate: valiForm(ProfileSchema),
  })

  onSettled(() => {
    fetchAdminProfile()
      .then((prof) => {
        if (!prof) return
        setValues(profileForm, {
          name: prof.name,
          initials: prof.initials,
          email: prof.email,
          phone: prof.phone,
          location: prof.location,
          linkedin: prof.linkedin,
          github: prof.github,
          avatarUrl: prof.avatarUrl ?? "",
          available: prof.available,
          translations: prof.translations,
        })
      })
      .finally(() => setLoading(false))
  })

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
        available: values.available,
        translations: values.translations,
      })
      setSavedMsg("Profile saved.")
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save profile"))
    }
  }

  const otherLang = (): Language => (lang() === "en" ? "id" : "en")
  const hasOtherLangErrors = () => {
    const prefix = `translations.${otherLang()}.`
    return Object.keys(profileForm.errors).some((k) => k.startsWith(prefix))
  }

  return (
    <>
      <PageHeader
        title="Profile"
        subtitle="Singleton hero, about copy, and contact details."
      />

      <Show when={!loading()} fallback={<Skeleton class="h-64 w-full" />}>
        <Form onSubmit={handleSubmit} class="space-y-6">
          <FormCard title="Identity & Contact">
            <Field name="avatarUrl">
              {(field) => (
                <FormField
                  label="Profile photo"
                  hint="Shown on the landing page hero and embedded in the generated PDF CV. Leave empty to use the default photo."
                >
                  <ImageUpload
                    value={field.value}
                    onChange={(url) => setValue(profileForm, "avatarUrl", url)}
                    folder="profile"
                    variant="avatar"
                    title="Drop profile photo here, or browse"
                  />
                </FormField>
              )}
            </Field>

            <div class="grid gap-4 sm:grid-cols-2">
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
                  <div class="flex flex-col gap-1.5">
                    <span class="text-xs font-medium text-slate-300">
                      Availability
                    </span>
                    <div class="pt-1.5">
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
            title="Localized Copy"
            actions={<LocaleTabs active={lang()} onChange={setLang} />}
          >
            <Show when={hasOtherLangErrors()}>
              <Alert variant="warning">
                <AlertDescription class="text-xs">
                  Please check required fields in {otherLang().toUpperCase()} tab as
                  well.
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
                      otherValue={profileForm.values.translations[otherLang()].role}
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

            <div class="grid gap-4 sm:grid-cols-2">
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
                          profileForm.values.translations[otherLang()].headlineLine1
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

          <Button
            type="submit"
            variant="gradient"
            size="lg"
            disabled={profileForm.submitting}
            class="h-10 rounded-xl px-5"
          >
            {profileForm.submitting ? "Saving…" : "Save profile"}
          </Button>
        </Form>
      </Show>
    </>
  )
}
