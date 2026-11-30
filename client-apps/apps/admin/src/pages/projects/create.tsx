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
  Checkbox,
  MaskInput,
  SelectInput,
  Skeleton,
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
  TagInput,
} from "../../components/FormPrimitives.tsx"
import { LinkButton } from "../../components/AdminUi.tsx"
import {
  createAdminProject,
  fetchAdminProject,
  fetchAdminProjects,
  getErrorMessage,
  updateAdminProject,
} from "../../lib/api.ts"

const ProjectTxSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.nonEmpty("Project name is required")),
  tagline: v.pipe(v.string(), v.trim(), v.nonEmpty("Tagline is required")),
  description: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty("Description is required")
  ),
  impact: v.pipe(v.string(), v.trim()),
})

const ProjectSchema = v.object({
  category: v.pipe(v.string(), v.trim(), v.nonEmpty("Category is required")),
  accent: v.string(),
  link: v.string(),
  coverImage: v.string(),
  stack: v.array(v.string()),
  order: v.number(),
  featured: v.boolean(),
  translations: v.object({
    en: ProjectTxSchema,
    id: ProjectTxSchema,
  }),
})

type ProjectFormValues = v.InferInput<typeof ProjectSchema>

const emptyProject = (): ProjectFormValues => ({
  category: "Web",
  accent: "violet",
  link: "",
  coverImage: "",
  stack: [],
  order: 0,
  featured: false,
  translations: {
    en: { name: "", tagline: "", description: "", impact: "" },
    id: { name: "", tagline: "", description: "", impact: "" },
  },
})

export function ProjectFormPage(props: { id?: string; listHref?: string }) {
  const router = useRouter()
  const listHref = () => props.listHref ?? "/profile/projects"
  const isEdit = () => Boolean(props.id)

  const [loading, setLoading] = createSignal(Boolean(props.id))
  const [formError, setFormError] = createSignal<string | null>(null)
  const [lang, setLang] = createSignal<Language>("en")

  const [projectForm, { Form, Field }] = createForm<ProjectFormValues>({
    initialValues: emptyProject(),
    validate: valiForm(ProjectSchema),
  })

  createEffect(
    () => props.id,
    (id) => {
      if (!id) {
        setLoading(true)
        fetchAdminProjects()
          .then((items) => {
            const next =
              items.length > 0 ? Math.max(...items.map((i) => i.order)) + 1 : 0
            setValue(projectForm, "order", next)
          })
          .catch(() => {})
          .finally(() => setLoading(false))
        return
      }
      setLoading(true)
      fetchAdminProject(id)
        .then((item) => {
          setValues(projectForm, {
            category: item.category,
            accent: item.accent ?? "violet",
            link: item.link ?? "",
            coverImage: item.coverImage ?? "",
            stack: item.stack,
            order: item.order,
            featured: item.featured,
            translations: {
              en: {
                ...item.translations.en,
                impact: item.translations.en.impact ?? "",
              },
              id: {
                ...item.translations.id,
                impact: item.translations.id.impact ?? "",
              },
            },
          })
        })
        .catch((err) =>
          setFormError(getErrorMessage(err, "Failed to load project"))
        )
        .finally(() => setLoading(false))
    }
  )

  const otherLang = (): Language => (lang() === "en" ? "id" : "en")
  const hasOtherLangErrors = () => {
    const prefix = `translations.${otherLang()}.`
    return Object.keys(projectForm.errors).some((k) => k.startsWith(prefix))
  }

  const handleSubmit: SubmitHandler<ProjectFormValues> = async (values) => {
    setFormError(null)
    try {
      const payload = {
        category: values.category,
        accent: values.accent,
        link: values.link.trim(),
        coverImage: values.coverImage.trim(),
        stack: values.stack,
        order: Number(values.order) || 0,
        featured: values.featured,
        translations: values.translations,
      }
      if (isEdit() && props.id) {
        await updateAdminProject(props.id, payload)
      } else {
        await createAdminProject(payload)
      }
      router.navigate(listHref())
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save project"))
    }
  }

  return (
    <>
      <PageHeader
        title={isEdit() ? "Edit project" : "New project"}
        actions={
          <LinkButton href={listHref()} variant="secondary">
            Back to projects
          </LinkButton>
        }
      />

      <Show when={!loading()} fallback={<Skeleton class="h-64 w-full" />}>
        <Form onSubmit={handleSubmit} class="space-y-6">
          <FormCard title="Project Metadata">
            <div class="grid gap-4 sm:grid-cols-3">
              <Field name="category">
                {(field) => (
                  <SelectInput
                    label="Category"
                    required
                    options={["Web", "Mobile", "Backend", "Landing"]}
                    value={field.value}
                    onValueChange={(val) =>
                      setValue(projectForm, "category", val)
                    }
                    isInvalid={Boolean(field.error)}
                    errorMessage={field.error}
                  />
                )}
              </Field>

              <Field name="accent">
                {(field) => (
                  <SelectInput
                    label="Accent"
                    options={["violet", "cyan", "emerald", "amber", "rose"]}
                    value={field.value}
                    onValueChange={(val) =>
                      setValue(projectForm, "accent", val)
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
                    onValueChange={(val) => setValue(projectForm, "order", val)}
                    isInvalid={Boolean(field.error)}
                    errorMessage={field.error}
                  />
                )}
              </Field>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <Field name="link">
                {(field, fieldProps) => (
                  <TextInput
                    {...fieldProps}
                    label="External URL (optional)"
                    value={field.value}
                    isInvalid={Boolean(field.error)}
                    errorMessage={field.error}
                    placeholder="https://..."
                  />
                )}
              </Field>

              <Field name="featured">
                {(field) => (
                  <div class="flex flex-col gap-1.5">
                    <span class="text-xs font-medium text-slate-300">
                      Featured
                    </span>
                    <div class="pt-2">
                      <Checkbox
                        checked={field.value}
                        onChange={(checked) =>
                          setValue(projectForm, "featured", checked)
                        }
                        label="Mark as featured project"
                      />
                    </div>
                  </div>
                )}
              </Field>
            </div>

            <Field name="coverImage">
              {(field) => (
                <FormField label="Cover image">
                  <ImageUpload
                    value={field.value}
                    onChange={(url) => setValue(projectForm, "coverImage", url)}
                  />
                </FormField>
              )}
            </Field>

            <Field name="stack">
              {(field) => (
                <FormField label="Tech stack">
                  <TagInput
                    values={field.value}
                    onChange={(next) => setValue(projectForm, "stack", next)}
                    placeholder="Add tech (e.g. TypeScript, PostgreSQL)"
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

            <Field name={`translations.${lang()}.name`}>
              {(field, fieldProps) => (
                <FormField
                  label="Project name"
                  actions={
                    <AiAssistBar
                      fieldType="project.name"
                      lang={lang()}
                      value={field.value}
                      otherValue={
                        projectForm.values.translations[otherLang()].name
                      }
                      context={() => ({
                        category: projectForm.values.category,
                        stack: projectForm.values.stack,
                      })}
                      onResult={(res) =>
                        setValue(
                          projectForm,
                          `translations.${lang()}.name`,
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

            <Field name={`translations.${lang()}.tagline`}>
              {(field, fieldProps) => (
                <FormField
                  label="Tagline"
                  actions={
                    <AiAssistBar
                      fieldType="project.tagline"
                      lang={lang()}
                      value={field.value}
                      otherValue={
                        projectForm.values.translations[otherLang()].tagline
                      }
                      context={() => ({
                        name: projectForm.values.translations[lang()].name,
                        stack: projectForm.values.stack,
                      })}
                      onResult={(res) =>
                        setValue(
                          projectForm,
                          `translations.${lang()}.tagline`,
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

            <Field name={`translations.${lang()}.description`}>
              {(field, fieldProps) => (
                <FormField
                  label="Description"
                  actions={
                    <AiAssistBar
                      fieldType="project.description"
                      lang={lang()}
                      value={field.value}
                      otherValue={
                        projectForm.values.translations[otherLang()].description
                      }
                      context={() => ({
                        name: projectForm.values.translations[lang()].name,
                        tagline:
                          projectForm.values.translations[lang()].tagline,
                        stack: projectForm.values.stack,
                      })}
                      onResult={(res) =>
                        setValue(
                          projectForm,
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

            <Field name={`translations.${lang()}.impact`}>
              {(field, fieldProps) => (
                <FormField
                  label="Impact (optional)"
                  hint="One measurable outcome — e.g. faster checkout, stable peak traffic."
                >
                  <TextArea
                    {...fieldProps}
                    rows={2}
                    value={field.value ?? ""}
                    isInvalid={Boolean(field.error)}
                    errorMessage={field.error}
                    placeholder="e.g. Reduced checkout steps and stable peak-hour transactions."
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
              disabled={projectForm.submitting}
              class="h-10 rounded-xl px-5"
            >
              {projectForm.submitting
                ? "Saving…"
                : isEdit()
                  ? "Update project"
                  : "Create project"}
            </Button>
          </div>
        </Form>
      </Show>
    </>
  )
}
