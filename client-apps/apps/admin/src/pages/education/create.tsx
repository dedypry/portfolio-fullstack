import { Show, createEffect, createSignal } from "solid-js"
import * as v from "valibot"
import {
  createForm,
  setValue,
  setValues,
  useRouter,
  valiForm,
  type Language,
  type SubmitHandler,
} from "@repo/libs"
import {
  Alert,
  AlertDescription,
  Button,
  MaskInput,
  Skeleton,
  TextArea,
  TextInput,
} from "@repo/ui"
import {
  AiAssistBar,
  FormCard,
  FormField,
  LocaleTabs,
  PageHeader,
} from "../../components/FormPrimitives.tsx"
import { LinkButton } from "../../components/AdminUi.tsx"
import {
  createAdminEducation,
  fetchAdminEducation,
  fetchAdminEducationList,
  getErrorMessage,
  updateAdminEducation,
} from "../../lib/api.ts"

const EducationTxSchema = v.object({
  degree: v.pipe(v.string(), v.trim(), v.nonEmpty("Degree is required")),
  description: v.string(),
})

const EducationSchema = v.object({
  school: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("School / University is required")
  ),
  location: v.pipe(v.string(), v.trim(), v.nonEmpty("Location is required")),
  period: v.pipe(v.string(), v.trim(), v.nonEmpty("Period is required")),
  order: v.number(),
  translations: v.object({
    en: EducationTxSchema,
    id: EducationTxSchema,
  }),
})

type EducationFormValues = v.InferInput<typeof EducationSchema>

const emptyEducation = (): EducationFormValues => ({
  school: "",
  location: "",
  period: "",
  order: 0,
  translations: {
    en: { degree: "", description: "" },
    id: { degree: "", description: "" },
  },
})

export function EducationFormPage(props: { id?: string; listHref?: string }) {
  const router = useRouter()
  const listHref = () => props.listHref ?? "/profile/education"
  const isEdit = () => Boolean(props.id)

  const [loading, setLoading] = createSignal(Boolean(props.id))
  const [formError, setFormError] = createSignal<string | null>(null)
  const [lang, setLang] = createSignal<Language>("en")

  const [eduForm, { Form, Field }] = createForm<EducationFormValues>({
    initialValues: emptyEducation(),
    validate: valiForm(EducationSchema),
  })

  createEffect(
    () => props.id,
    (id) => {
      if (!id) {
        setLoading(true)
        fetchAdminEducationList()
          .then((items) => {
            const next =
              items.length > 0 ? Math.max(...items.map((i) => i.order)) + 1 : 0
            setValue(eduForm, "order", next)
          })
          .catch(() => {})
          .finally(() => setLoading(false))
        return
      }
      setLoading(true)
      fetchAdminEducation(id)
        .then((item) => {
          setValues(eduForm, {
            school: item.school,
            location: item.location,
            period: item.period,
            order: item.order,
            translations: {
              en: {
                degree: item.translations.en.degree,
                description: item.translations.en.description ?? "",
              },
              id: {
                degree: item.translations.id.degree,
                description: item.translations.id.description ?? "",
              },
            },
          })
        })
        .catch((err) =>
          setFormError(getErrorMessage(err, "Failed to load education"))
        )
        .finally(() => setLoading(false))
    }
  )

  const otherLang = (): Language => (lang() === "en" ? "id" : "en")
  const hasOtherLangErrors = () => {
    const prefix = `translations.${otherLang()}.`
    return Object.keys(eduForm.errors).some((k) => k.startsWith(prefix))
  }

  const handleSubmit: SubmitHandler<EducationFormValues> = async (values) => {
    setFormError(null)
    try {
      const payload = {
        school: values.school.trim(),
        location: values.location.trim(),
        period: values.period.trim(),
        order: Number(values.order) || 0,
        translations: values.translations,
      }
      if (isEdit() && props.id) {
        await updateAdminEducation(props.id, payload)
      } else {
        await createAdminEducation(payload)
      }
      router.navigate(listHref())
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save education"))
    }
  }

  return (
    <>
      <PageHeader
        title={isEdit() ? "Edit education" : "New education"}
        actions={
          <LinkButton href={listHref()} variant="secondary">
            Back to education
          </LinkButton>
        }
      />

      <Show when={!loading()} fallback={<Skeleton class="h-64 w-full" />}>
        <Form onSubmit={handleSubmit} class="space-y-6">
          <FormCard title="School Details">
            <div class="grid gap-4 sm:grid-cols-2">
              <Field name="school">
                {(field, fieldProps) => (
                  <TextInput
                    {...fieldProps}
                    label="School / University"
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
                    placeholder="2019 — 2022"
                  />
                )}
              </Field>
              <Field name="order">
                {(field) => (
                  <MaskInput
                    label="Order"
                    mode="number"
                    value={field.value}
                    onValueChange={(val) => setValue(eduForm, "order", val)}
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
                  Please check required fields in {otherLang().toUpperCase()}{" "}
                  tab as well.
                </AlertDescription>
              </Alert>
            </Show>

            <Field name={`translations.${lang()}.degree`}>
              {(field, fieldProps) => (
                <FormField
                  label="Degree"
                  actions={
                    <AiAssistBar
                      fieldType="education.degree"
                      lang={lang()}
                      value={field.value}
                      otherValue={
                        eduForm.values.translations[otherLang()].degree
                      }
                      context={() => ({ school: eduForm.values.school })}
                      onResult={(res) =>
                        setValue(eduForm, `translations.${lang()}.degree`, res)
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

            <Field name={`translations.${lang()}.description`}>
              {(field, fieldProps) => (
                <FormField
                  label="Description (optional)"
                  actions={
                    <AiAssistBar
                      fieldType="education.description"
                      lang={lang()}
                      value={field.value}
                      otherValue={
                        eduForm.values.translations[otherLang()].description
                      }
                      context={() => ({
                        school: eduForm.values.school,
                        degree: eduForm.values.translations[lang()].degree,
                      })}
                      onResult={(res) =>
                        setValue(
                          eduForm,
                          `translations.${lang()}.description`,
                          res
                        )
                      }
                    />
                  }
                >
                  <TextArea
                    {...fieldProps}
                    rows={3}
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

          <div class="flex justify-end">
            <Button
              type="submit"
              variant="gradient"
              size="lg"
              disabled={eduForm.submitting}
              class="h-10 rounded-xl px-5"
            >
              {eduForm.submitting
                ? "Saving…"
                : isEdit()
                  ? "Update education"
                  : "Create education"}
            </Button>
          </div>
        </Form>
      </Show>
    </>
  )
}
