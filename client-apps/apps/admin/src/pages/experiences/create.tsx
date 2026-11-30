import { Show, createEffect, createSignal } from "solid-js"
import * as v from "valibot"
import {
  createForm,
  setValue,
  setValues,
  useRouter,
  valiForm,
  type ExperienceTx,
  type ExperienceTypeDb,
  type Language,
  type SubmitHandler,
  type Translations,
} from "@repo/libs"
import {
  Alert,
  AlertDescription,
  Button,
  MaskInput,
  SelectInput,
  Skeleton,
  TextInput,
} from "@repo/ui"
import {
  AiAssistBar,
  FormCard,
  FormField,
  HighlightsInput,
  LocaleTabs,
  PageHeader,
  TagInput,
} from "../../components/FormPrimitives.tsx"
import { LinkButton } from "../../components/AdminUi.tsx"
import {
  createAdminExperience,
  fetchAdminExperience,
  fetchAdminExperiences,
  getErrorMessage,
  updateAdminExperience,
} from "../../lib/api.ts"

const ExperienceTxSchema = v.object({
  role: v.pipe(v.string(), v.trim(), v.nonEmpty("Role title is required")),
  highlights: v.pipe(
    v.array(v.string()),
    v.check(
      (items) => items.some((item) => item.trim().length > 0),
      "At least one highlight is required"
    )
  ),
})

const ExperienceSchema = v.object({
  company: v.pipe(v.string(), v.trim(), v.nonEmpty("Company is required")),
  location: v.pipe(v.string(), v.trim(), v.nonEmpty("Location is required")),
  period: v.pipe(v.string(), v.trim(), v.nonEmpty("Period is required")),
  type: v.picklist(["FULL_TIME", "FREELANCE", "CONTRACT", "INTERNSHIP"]),
  stack: v.array(v.string()),
  order: v.number(),
  translations: v.object({
    en: ExperienceTxSchema,
    id: ExperienceTxSchema,
  }),
})

type ExperienceFormValues = v.InferInput<typeof ExperienceSchema>

const emptyExperience = (): ExperienceFormValues => ({
  company: "",
  location: "",
  period: "",
  type: "FULL_TIME",
  stack: [],
  order: 0,
  translations: {
    en: { role: "", highlights: [""] },
    id: { role: "", highlights: [""] },
  },
})

export function ExperienceFormPage(props: { id?: string; listHref?: string }) {
  const router = useRouter()
  const listHref = () => props.listHref ?? "/profile/experience"
  const isEdit = () => Boolean(props.id)

  const [loading, setLoading] = createSignal(Boolean(props.id))
  const [formError, setFormError] = createSignal<string | null>(null)
  const [lang, setLang] = createSignal<Language>("en")

  const [expForm, { Form, Field }] = createForm<ExperienceFormValues>({
    initialValues: emptyExperience(),
    validate: valiForm(ExperienceSchema),
  })

  createEffect(
    () => props.id,
    (id) => {
      if (!id) {
        setLoading(true)
        fetchAdminExperiences()
          .then((items) => {
            const next =
              items.length > 0 ? Math.max(...items.map((i) => i.order)) + 1 : 0
            setValue(expForm, "order", next)
          })
          .catch(() => {})
          .finally(() => setLoading(false))
        return
      }
      setLoading(true)
      fetchAdminExperience(id)
        .then((item) => {
          setValues(expForm, {
            company: item.company,
            location: item.location,
            period: item.period,
            type: item.type,
            stack: item.stack,
            order: item.order,
            translations: item.translations,
          })
        })
        .catch((err) =>
          setFormError(getErrorMessage(err, "Failed to load experience"))
        )
        .finally(() => setLoading(false))
    }
  )

  const otherLang = (): Language => (lang() === "en" ? "id" : "en")
  const hasOtherLangErrors = () => {
    const prefix = `translations.${otherLang()}.`
    return Object.keys(expForm.errors).some((k) => k.startsWith(prefix))
  }

  const handleSubmit: SubmitHandler<ExperienceFormValues> = async (values) => {
    setFormError(null)
    try {
      const cleanedTx: Translations<ExperienceTx> = {
        en: {
          role: values.translations.en.role.trim(),
          highlights: values.translations.en.highlights
            .map((h) => h.trim())
            .filter(Boolean),
        },
        id: {
          role: values.translations.id.role.trim(),
          highlights: values.translations.id.highlights
            .map((h) => h.trim())
            .filter(Boolean),
        },
      }
      const payload = {
        company: values.company.trim(),
        location: values.location.trim(),
        period: values.period.trim(),
        type: values.type,
        stack: values.stack,
        order: Number(values.order) || 0,
        translations: cleanedTx,
      }
      if (isEdit() && props.id) {
        await updateAdminExperience(props.id, payload)
      } else {
        await createAdminExperience(payload)
      }
      router.navigate(listHref())
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save experience"))
    }
  }

  return (
    <>
      <PageHeader
        title={isEdit() ? "Edit experience" : "New experience"}
        actions={
          <LinkButton href={listHref()} variant="secondary">
            Back to experience
          </LinkButton>
        }
      />

      <Show when={!loading()} fallback={<Skeleton class="h-64 w-full" />}>
        <Form onSubmit={handleSubmit} class="space-y-6">
          <FormCard title="Employment Details">
            <div class="grid gap-4 sm:grid-cols-2">
              <Field name="company">
                {(field, fieldProps) => (
                  <TextInput
                    {...fieldProps}
                    label="Company"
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
              <Field name="period">
                {(field, fieldProps) => (
                  <TextInput
                    {...fieldProps}
                    label="Period"
                    required
                    value={field.value}
                    isInvalid={Boolean(field.error)}
                    errorMessage={field.error}
                    placeholder="Mar 2024 — Present"
                  />
                )}
              </Field>
              <div class="grid grid-cols-2 gap-3">
                <Field name="type">
                  {(field) => (
                    <SelectInput
                      label="Type"
                      required
                      options={[
                        "FULL_TIME",
                        "FREELANCE",
                        "CONTRACT",
                        "INTERNSHIP",
                      ]}
                      value={field.value}
                      onValueChange={(val) =>
                        setValue(expForm, "type", val as ExperienceTypeDb)
                      }
                      isInvalid={Boolean(field.error)}
                      errorMessage={field.error}
                    />
                  )}
                </Field>
                <Field name="order">
                  {(field) => (
                    <MaskInput
                      label="Order"
                      mode="number"
                      value={field.value}
                      onValueChange={(val) => setValue(expForm, "order", val)}
                      isInvalid={Boolean(field.error)}
                      errorMessage={field.error}
                    />
                  )}
                </Field>
              </div>
            </div>

            <Field name="stack">
              {(field) => (
                <FormField label="Tech stack">
                  <TagInput
                    values={field.value}
                    onChange={(next) => setValue(expForm, "stack", next)}
                  />
                </FormField>
              )}
            </Field>
          </FormCard>

          <FormCard
            title="Localized Copy"
            actions={<LocaleTabs active={lang()} onChange={setLang} />}
          >
            <Show when={hasOtherLangErrors()}>
              <Alert variant="warning">
                <AlertDescription class="text-xs">
                  Please check required fields in {otherLang().toUpperCase()}{" "}
                  tab as well.
                </AlertDescription>
              </Alert>
            </Show>

            <Field name={`translations.${lang()}.role`}>
              {(field, fieldProps) => (
                <FormField
                  label="Role title"
                  actions={
                    <AiAssistBar
                      fieldType="experience.role"
                      lang={lang()}
                      value={field.value}
                      otherValue={expForm.values.translations[otherLang()].role}
                      context={() => ({
                        company: expForm.values.company,
                        stack: expForm.values.stack,
                      })}
                      onResult={(res) =>
                        setValue(expForm, `translations.${lang()}.role`, res)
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

            <Field name={`translations.${lang()}.highlights`}>
              {(field) => (
                <FormField label="Highlights">
                  <HighlightsInput
                    values={field.value}
                    onChange={(next) =>
                      setValue(
                        expForm,
                        `translations.${lang()}.highlights`,
                        next
                      )
                    }
                  />
                  <Show when={field.error}>
                    <p class="mt-1 text-xs font-medium text-rose-400">
                      {field.error}
                    </p>
                  </Show>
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

          <div class="flex justify-end">
            <Button
              type="submit"
              variant="gradient"
              size="lg"
              disabled={expForm.submitting}
              class="h-10 rounded-xl px-5"
            >
              {expForm.submitting
                ? "Saving…"
                : isEdit()
                  ? "Update experience"
                  : "Create experience"}
            </Button>
          </div>
        </Form>
      </Show>
    </>
  )
}
