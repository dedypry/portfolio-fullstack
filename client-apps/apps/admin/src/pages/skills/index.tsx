import { For, Show, createSignal, onSettled } from "solid-js"
import * as v from "valibot"
import {
  createForm,
  reset,
  setValue,
  valiForm,
  type AdminSkillGroup,
  type Language,
  type SubmitHandler,
} from "@repo/libs"
import {
  Alert,
  AlertDescription,
  Badge,
  Button,
  Checkbox,
  MaskInput,
  Skeleton,
  TextInput,
} from "@repo/ui"
import {
  FormCard,
  LocaleTabs,
  PageHeader,
} from "../../components/FormPrimitives.tsx"
import { PlusIcon, TrashIcon } from "../../components/Icons.tsx"
import {
  createSkill,
  createSkillGroup,
  deleteSkill,
  deleteSkillGroup,
  fetchAdminSkillGroups,
  getErrorMessage,
  requestAiAssist,
} from "../../lib/api.ts"

const SkillGroupSchema = v.object({
  order: v.number(),
  translations: v.object({
    en: v.object({ title: v.string() }),
    id: v.object({ title: v.string() }),
  }),
})

type SkillGroupFormValues = v.InferInput<typeof SkillGroupSchema>

const emptySkillGroup = (): SkillGroupFormValues => ({
  order: 0,
  translations: {
    en: { title: "" },
    id: { title: "" },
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

export function SkillsPage(props?: { embedded?: boolean }) {
  const [groups, setGroups] = createSignal<AdminSkillGroup[]>([])
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<string | null>(null)
  const [lang, setLang] = createSignal<Language>("en")
  const [autoSaveBoth, setAutoSaveBoth] = createSignal(true)
  const [skillDrafts, setSkillDrafts] = createSignal<Record<string, string>>({})

  const validateBase = valiForm<SkillGroupFormValues>(SkillGroupSchema)

  const [groupForm, { Form, Field }] = createForm<SkillGroupFormValues>({
    initialValues: emptySkillGroup(),
    validate: async (values) => {
      const errors = await validateBase(values)
      const enTitle = values.translations.en.title.trim()
      const idTitle = values.translations.id.title.trim()

      if (autoSaveBoth()) {
        if (!enTitle && !idTitle) {
          errors[`translations.${lang()}.title`] = "Title is required"
        }
      } else {
        if (!enTitle) {
          errors["translations.en.title"] = "Title (EN) is required"
        }
        if (!idTitle) {
          errors["translations.id.title"] = "Title (ID) is required"
        }
      }

      return errors
    },
  })

  const nextOrder = (list: AdminSkillGroup[]) =>
    list.length > 0 ? Math.max(...list.map((g) => g.order)) + 1 : 0

  const load = () => {
    setLoading(true)
    fetchAdminSkillGroups()
      .then((res) => {
        setGroups(res)
        if (!groupForm.dirty) {
          setValue(groupForm, "order", nextOrder(res))
        }
      })
      .finally(() => setLoading(false))
  }

  onSettled(() => {
    load()
  })

  const otherLang = (): Language => (lang() === "en" ? "id" : "en")
  const hasOtherLangErrors = () =>
    !autoSaveBoth() &&
    Boolean(groupForm.errors[`translations.${otherLang()}.title`])

  const translateTitle = async (
    text: string,
    fromLang: Language,
    toLang: Language
  ): Promise<string> => {
    try {
      const translated = await requestAiAssist({
        action: "translate",
        text,
        fromLang,
        toLang,
        fieldType: "freeform",
      })
      const cleaned = translated.trim().replace(/^["']|["']$/g, "")
      return cleaned || text
    } catch {
      return text
    }
  }

  const uniqueKey = (base: string): string => {
    const clean = base || `group-${Date.now()}`
    const existing = new Set(groups().map((g) => g.key.toLowerCase()))
    if (!existing.has(clean)) return clean
    let suffix = 2
    while (existing.has(`${clean}-${suffix}`)) {
      suffix += 1
    }
    return `${clean}-${suffix}`
  }

  const handleCreateGroup: SubmitHandler<SkillGroupFormValues> = async (
    values
  ) => {
    setError(null)
    try {
      let enTitle = values.translations.en.title.trim()
      let idTitle = values.translations.id.title.trim()

      if (autoSaveBoth()) {
        if (enTitle && !idTitle) {
          idTitle = await translateTitle(enTitle, "en", "id")
        } else if (idTitle && !enTitle) {
          enTitle = await translateTitle(idTitle, "id", "en")
        }
      }

      const key = uniqueKey(slugify(enTitle || idTitle))

      await createSkillGroup({
        key,
        order: Number(values.order) || 0,
        translations: {
          en: { title: enTitle },
          id: { title: idTitle },
        },
      })
      reset(groupForm, { ...emptySkillGroup(), order: nextOrder(groups()) })
      load()
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create skill group"))
    }
  }

  const handleDeleteGroup = async (id: string) => {
    if (!confirm("Delete this skill group and all its skills?")) return
    await deleteSkillGroup(id)
    load()
  }

  const handleAddSkill = async (group: AdminSkillGroup) => {
    const name = (skillDrafts()[group.id] ?? "").trim()
    if (!name) return
    setError(null)
    try {
      await createSkill({
        name,
        proficiency: null,
        order: group.skills.length,
        groupId: group.id,
      })
      setSkillDrafts((prev) => ({ ...prev, [group.id]: "" }))
      load()
    } catch (err) {
      setError(getErrorMessage(err, "Failed to add skill"))
    }
  }

  const handleDeleteSkill = async (id: string) => {
    await deleteSkill(id)
    load()
  }

  return (
    <>
      <Show
        when={!props?.embedded}
        fallback={
          <div class="mb-3">
            <h2 class="text-base font-semibold text-white">Skills</h2>
            <p class="mt-0.5 text-xs text-slate-400">
              Skill groups and items on your portfolio.
            </p>
          </div>
        }
      >
        <PageHeader
          title="Skills"
          subtitle="Manage skill groups and items displayed on your portfolio."
        />
      </Show>

      <Show when={error()}>
        {(err) => (
          <Alert variant="destructive" class="mb-6">
            <AlertDescription>{err()}</AlertDescription>
          </Alert>
        )}
      </Show>

      <div class="mb-8">
        <FormCard
          title="New Skill Group"
          actions={<LocaleTabs active={lang()} onChange={setLang} />}
        >
          <Show when={hasOtherLangErrors()}>
            <Alert variant="warning">
              <AlertDescription class="text-xs">
                Please fill in Title in {otherLang().toUpperCase()} tab as well.
              </AlertDescription>
            </Alert>
          </Show>

          <Form onSubmit={handleCreateGroup} class="space-y-4">
            <div class="grid items-start gap-4 sm:grid-cols-[1fr_240px]">
              <Field name={`translations.${lang()}.title`}>
                {(field, fieldProps) => (
                  <TextInput
                    {...fieldProps}
                    label="Title"
                    required
                    value={field.value}
                    isInvalid={Boolean(field.error)}
                    errorMessage={field.error}
                    placeholder={
                      lang() === "en" ? "DevOps" : "DevOps & Infrastruktur"
                    }
                  />
                )}
              </Field>

              <div class="flex items-start gap-2">
                <Field name="order">
                  {(field) => (
                    <MaskInput
                      label="Order"
                      mode="number"
                      value={field.value}
                      onValueChange={(val) => setValue(groupForm, "order", val)}
                      isInvalid={Boolean(field.error)}
                      errorMessage={field.error}
                      class="flex-1"
                    />
                  )}
                </Field>
                <Button
                  type="submit"
                  variant="gradient"
                  disabled={groupForm.submitting}
                  class="mt-[22px] h-[42px] shrink-0 rounded-xl px-4"
                >
                  <PlusIcon size={14} />
                  {groupForm.submitting ? "Adding…" : "Add"}
                </Button>
              </div>
            </div>

            <Checkbox
              checked={autoSaveBoth()}
              onChange={setAutoSaveBoth}
              label="Auto-save to both languages (EN & ID)"
              description="Automatically translates and saves to the other language if left empty."
            />
          </Form>
        </FormCard>
      </div>

      <Show when={!loading()} fallback={<Skeleton class="h-48 w-full" />}>
        <div class="grid gap-6 md:grid-cols-2">
          <For each={groups()}>
            {(group) => (
              <div class="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <h2 class="text-base font-semibold text-white">
                      {group.translations[lang()].title}
                    </h2>
                    <div class="mt-0.5 font-mono text-xs text-slate-400">
                      key: {group.key} · order: {group.order}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => void handleDeleteGroup(group.id)}
                    class="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-rose-300 hover:bg-rose-500/20"
                  >
                    <TrashIcon size={13} />
                  </Button>
                </div>

                <div class="mt-4 flex flex-wrap gap-2">
                  <For each={group.skills}>
                    {(skill) => (
                      <Badge
                        variant="secondary"
                        round
                        class="gap-1.5 px-3 py-1 font-normal"
                      >
                        {skill.name}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          class="h-auto min-h-0 p-0 text-slate-400 hover:bg-transparent hover:text-rose-300"
                          onClick={() => void handleDeleteSkill(skill.id)}
                          title="Remove skill"
                          aria-label={`Remove ${skill.name}`}
                        >
                          ×
                        </Button>
                      </Badge>
                    )}
                  </For>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    void handleAddSkill(group)
                  }}
                  class="mt-4 flex items-center gap-2"
                >
                  <TextInput
                    value={skillDrafts()[group.id] ?? ""}
                    onValueChange={(val) =>
                      setSkillDrafts((prev) => ({ ...prev, [group.id]: val }))
                    }
                    placeholder="Add skill name..."
                    class="flex-1"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    class="h-[42px] shrink-0 rounded-xl border-white/10 bg-white/5 px-4 text-slate-200 hover:bg-white/10"
                  >
                    <PlusIcon size={14} />
                    Add
                  </Button>
                </form>
              </div>
            )}
          </For>
        </div>
      </Show>
    </>
  )
}
