import { Show, createEffect, createSignal } from "solid-js"
import * as v from "valibot"
import {
  createForm,
  setValue,
  setValues,
  useRouter,
  valiForm,
  type BlogStatus,
  type Language,
  type SubmitHandler,
} from "@repo/libs"
import {
  Alert,
  AlertDescription,
  Button,
  DateTimePicker,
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
  RichEditor,
  TagInput,
} from "../../components/FormPrimitives.tsx"
import { LinkButton } from "../../components/AdminUi.tsx"
import {
  createAdminBlog,
  fetchAdminBlog,
  getErrorMessage,
  updateAdminBlog,
} from "../../lib/api.ts"
import { BlogCategorySelect } from "./BlogCategorySelect.tsx"

const BlogTxSchema = v.object({
  title: v.pipe(v.string(), v.trim(), v.nonEmpty("Title is required")),
  excerpt: v.pipe(v.string(), v.trim(), v.nonEmpty("Excerpt is required")),
  content: v.pipe(v.string(), v.trim(), v.nonEmpty("Content is required")),
})

const BlogSchema = v.object({
  slug: v.string(),
  categoryId: v.string(),
  status: v.picklist(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  publishedAt: v.string(),
  coverImage: v.string(),
  tags: v.array(v.string()),
  translations: v.object({
    en: BlogTxSchema,
    id: BlogTxSchema,
  }),
})

type BlogFormValues = v.InferInput<typeof BlogSchema>

const emptyBlog = (): BlogFormValues => ({
  slug: "",
  categoryId: "",
  status: "DRAFT",
  publishedAt: "",
  coverImage: "",
  tags: [],
  translations: {
    en: { title: "", excerpt: "", content: "" },
    id: { title: "", excerpt: "", content: "" },
  },
})

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

export function BlogFormPage(props: { id?: string }) {
  const router = useRouter()
  const isEdit = () => Boolean(props.id)

  const [loading, setLoading] = createSignal(Boolean(props.id))
  const [formError, setFormError] = createSignal<string | null>(null)
  const [lang, setLang] = createSignal<Language>("en")
  const [contentAiStreaming, setContentAiStreaming] = createSignal(false)

  const [blogForm, { Form, Field }] = createForm<BlogFormValues>({
    initialValues: emptyBlog(),
    validate: valiForm(BlogSchema),
  })

  createEffect(
    () => props.id,
    (id) => {
      if (!id) {
        setLoading(false)
        return
      }
      setLoading(true)
      fetchAdminBlog(id)
        .then((blog) => {
          setValues(blogForm, {
            slug: blog.slug,
            categoryId: blog.categoryId ?? "",
            status: blog.status,
            publishedAt: blog.publishedAt ? blog.publishedAt.slice(0, 16) : "",
            coverImage: blog.coverImage ?? "",
            tags: blog.tags,
            translations: blog.translations,
          })
        })
        .catch((err) =>
          setFormError(getErrorMessage(err, "Failed to load post"))
        )
        .finally(() => setLoading(false))
    }
  )

  const otherLang = (): Language => (lang() === "en" ? "id" : "en")
  const hasOtherLangErrors = () => {
    const prefix = `translations.${otherLang()}.`
    return Object.keys(blogForm.errors).some((k) => k.startsWith(prefix))
  }

  const handleSubmit: SubmitHandler<BlogFormValues> = async (values) => {
    setFormError(null)
    try {
      const generatedSlug =
        slugify(values.translations.en.title || values.translations.id.title) ||
        `post-${Date.now()}`
      const slug =
        isEdit() && values.slug.trim() ? values.slug.trim() : generatedSlug

      const payload = {
        slug,
        categoryId: values.categoryId.trim() || null,
        status: values.status,
        publishedAt: values.publishedAt
          ? new Date(values.publishedAt).toISOString()
          : null,
        coverImage: values.coverImage.trim(),
        tags: values.tags,
        translations: values.translations,
      }
      if (isEdit() && props.id) {
        await updateAdminBlog(props.id, payload)
      } else {
        await createAdminBlog(payload)
      }
      router.navigate("/blogs")
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to save blog post"))
    }
  }

  return (
    <>
      <PageHeader
        title={isEdit() ? "Edit blog post" : "New blog post"}
        actions={
          <LinkButton href="/blogs" variant="secondary">
            Back to posts
          </LinkButton>
        }
      />

      <Show when={!loading()} fallback={<Skeleton class="h-64 w-full" />}>
        <Form onSubmit={handleSubmit} class="space-y-6">
          <FormCard title="Cover image">
            <Field name="coverImage">
              {(field) => (
                <ImageUpload
                  value={field.value}
                  onChange={(url) => setValue(blogForm, "coverImage", url)}
                />
              )}
            </Field>
          </FormCard>

          <div class="grid items-start gap-6 lg:grid-cols-12">
            <div class="lg:col-span-8">
              <FormCard
                title="Article Content"
                actions={<LocaleTabs active={lang()} onChange={setLang} />}
              >
                <Show when={hasOtherLangErrors()}>
                  <Alert variant="warning">
                    <AlertDescription class="text-xs">
                      Please check required fields in{" "}
                      {otherLang().toUpperCase()} tab as well.
                    </AlertDescription>
                  </Alert>
                </Show>

                <Field name={`translations.${lang()}.title`}>
                  {(field, fieldProps) => (
                    <FormField
                      label="Title"
                      actions={
                        <AiAssistBar
                          fieldType="blog.title"
                          lang={lang()}
                          value={field.value}
                          otherValue={
                            blogForm.values.translations[otherLang()].title
                          }
                          context={() => ({ tags: blogForm.values.tags })}
                          onResult={(res) =>
                            setValue(
                              blogForm,
                              `translations.${lang()}.title`,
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

                <Field name={`translations.${lang()}.excerpt`}>
                  {(field, fieldProps) => (
                    <FormField
                      label="Excerpt"
                      actions={
                        <AiAssistBar
                          fieldType="blog.excerpt"
                          lang={lang()}
                          value={field.value}
                          otherValue={
                            blogForm.values.translations[otherLang()].excerpt
                          }
                          context={() => ({
                            title: blogForm.values.translations[lang()].title,
                            tags: blogForm.values.tags,
                          })}
                          onResult={(res) =>
                            setValue(
                              blogForm,
                              `translations.${lang()}.excerpt`,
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

                <Field name={`translations.${lang()}.content`}>
                  {(field) => (
                    <FormField
                      label="Body (HTML)"
                      labelBusy={contentAiStreaming()}
                      actions={
                        <AiAssistBar
                          fieldType="blog.content"
                          lang={lang()}
                          value={field.value}
                          otherValue={
                            blogForm.values.translations[otherLang()].content
                          }
                          context={() => ({
                            title: blogForm.values.translations[lang()].title,
                            excerpt:
                              blogForm.values.translations[lang()].excerpt,
                            tags: blogForm.values.tags,
                          })}
                          onStreaming={setContentAiStreaming}
                          onResult={(res) =>
                            setValue(
                              blogForm,
                              `translations.${lang()}.content`,
                              res
                            )
                          }
                        />
                      }
                    >
                      <RichEditor
                        value={field.value}
                        streaming={contentAiStreaming()}
                        onChange={(html) =>
                          setValue(
                            blogForm,
                            `translations.${lang()}.content`,
                            html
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
            </div>

            <div class="lg:col-span-4">
              <FormCard title="Post Settings">
                <div class="space-y-4">
                  <Field name="categoryId">
                    {(field) => (
                      <BlogCategorySelect
                        value={field.value ? field.value : null}
                        onValueChange={(id) =>
                          setValue(blogForm, "categoryId", id ?? "")
                        }
                        isInvalid={Boolean(field.error)}
                        errorMessage={field.error}
                      />
                    )}
                  </Field>

                  <Field name="status">
                    {(field) => (
                      <SelectInput
                        label="Status"
                        required
                        options={["DRAFT", "PUBLISHED", "ARCHIVED"]}
                        value={field.value}
                        onValueChange={(val) =>
                          setValue(blogForm, "status", val as BlogStatus)
                        }
                        isInvalid={Boolean(field.error)}
                        errorMessage={field.error}
                      />
                    )}
                  </Field>

                  <Field name="publishedAt">
                    {(field) => (
                      <DateTimePicker
                        label="Publish date (optional)"
                        placeholder="Pick date & time"
                        value={field.value}
                        onValueChange={(next) =>
                          setValue(blogForm, "publishedAt", next)
                        }
                        isInvalid={Boolean(field.error)}
                        errorMessage={field.error}
                        description="Leave empty to publish immediately when status is PUBLISHED."
                      />
                    )}
                  </Field>

                  <Field name="tags">
                    {(field) => (
                      <FormField label="Tags">
                        <TagInput
                          values={field.value}
                          onChange={(next) => setValue(blogForm, "tags", next)}
                          placeholder="Add tag (e.g. architecture, bun)"
                        />
                      </FormField>
                    )}
                  </Field>
                </div>
              </FormCard>
            </div>
          </div>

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
              disabled={blogForm.submitting}
              class="h-10 rounded-xl px-5"
            >
              {blogForm.submitting
                ? "Saving…"
                : isEdit()
                  ? "Update post"
                  : "Publish post"}
            </Button>
          </div>
        </Form>
      </Show>
    </>
  )
}
