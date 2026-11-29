import type { JSX } from "@solidjs/web"
import {
  For,
  Show,
  createEffect,
  createSignal,
  type ParentComponent,
} from "solid-js"
import { resolveAssetUrl, type AiFieldType, type Language } from "@repo/libs"
import { resolveProfileAvatarUrl } from "@repo/utils"
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dropzone,
  Tabs,
  TabsList,
  TabsTrigger,
  TextInput,
} from "@repo/ui"
import {
  getErrorMessage,
  requestAiAssist,
  uploadAdminImage,
} from "../lib/api.ts"
import { PlusIcon, SparklesIcon, SpinnerIcon, TrashIcon } from "./Icons.tsx"

export function PageHeader(props: {
  title: string
  subtitle?: string
  actions?: JSX.Element
}) {
  return (
    <div class="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {props.title}
        </h1>
        <Show when={props.subtitle}>
          {(sub) => <p class="mt-1 text-sm text-slate-400">{sub()}</p>}
        </Show>
      </div>
      <Show when={props.actions}>
        <div class="flex flex-wrap items-center gap-2">{props.actions}</div>
      </Show>
    </div>
  )
}

export const FormCard: ParentComponent<{
  title?: string
  description?: string
  actions?: JSX.Element
  dense?: boolean
}> = (props) => {
  const sectionPad = () =>
    props.dense ? "px-4 py-3 sm:px-4 sm:py-3.5" : "px-6 py-5"

  return (
    <Card class="border-white/10 bg-white/[0.03] p-0 ring-white/10">
      <Show when={props.title || props.actions}>
        <CardHeader
          class={`flex flex-row flex-wrap items-start justify-between gap-2 border-b border-white/10 ${sectionPad()}`}
        >
          <div>
            <Show when={props.title}>
              <CardTitle class="text-base font-semibold text-white">
                {props.title}
              </CardTitle>
            </Show>
            <Show when={props.description}>
              <CardDescription class="mt-0.5 text-xs text-slate-400">
                {props.description}
              </CardDescription>
            </Show>
          </div>
          {props.actions}
        </CardHeader>
      </Show>
      <CardContent class={`space-y-3 ${sectionPad()}`}>
        {props.children}
      </CardContent>
    </Card>
  )
}

export const FormField: ParentComponent<{
  label: string
  hint?: string
  actions?: JSX.Element
  labelBusy?: boolean
}> = (props) => {
  return (
    <div>
      <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <Show when={props.labelBusy}>
            <SpinnerIcon size={12} class="text-cyan-400" />
          </Show>
          {props.label}
        </label>
        {props.actions}
      </div>
      {props.children}
      <Show when={props.hint}>
        {(h) => <p class="mt-1 text-[11px] text-slate-500">{h()}</p>}
      </Show>
    </div>
  )
}

export function LocaleTabs(props: {
  active: Language
  onChange: (lang: Language) => void
}) {
  return (
    <Tabs
      value={props.active}
      onValueChange={(value) => props.onChange(value as Language)}
      class="gap-0"
    >
      <TabsList>
        <TabsTrigger value="en">English (EN)</TabsTrigger>
        <TabsTrigger value="id">Indonesia (ID)</TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

export function TagInput(props: {
  values: string[]
  onChange: (next: string[]) => void
  placeholder?: string
}) {
  const [draft, setDraft] = createSignal("")

  const addTag = () => {
    const clean = draft().trim()
    if (!clean) return
    if (!props.values.includes(clean)) {
      props.onChange([...props.values, clean])
    }
    setDraft("")
  }

  return (
    <div class="space-y-2">
      <Show when={props.values.length > 0}>
        <div class="flex flex-wrap gap-1.5">
          <For each={props.values}>
            {(tag, i) => (
              <Badge round class="gap-1.5 px-3 py-1 font-normal">
                {tag}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  class="h-auto min-h-0 p-0 text-indigo-300 hover:bg-transparent hover:text-white"
                  onClick={() =>
                    props.onChange(props.values.filter((_, idx) => idx !== i()))
                  }
                  aria-label={`Remove ${tag}`}
                >
                  ×
                </Button>
              </Badge>
            )}
          </For>
        </div>
      </Show>
      <div class="flex items-start gap-2">
        <TextInput
          value={draft()}
          onValueChange={setDraft}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              addTag()
            }
          }}
          placeholder={props.placeholder ?? "Add item & press Enter"}
          class="flex-1"
        />
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={addTag}
          class="h-[42px] shrink-0 rounded-xl border-white/10 bg-white/5 px-4 text-slate-200 hover:bg-white/10"
        >
          <PlusIcon size={14} />
          Add
        </Button>
      </div>
    </div>
  )
}

export function HighlightsInput(props: {
  values: string[]
  onChange: (next: string[]) => void
}) {
  const updateAt = (index: number, val: string) => {
    props.onChange(
      props.values.map((item, idx) => (idx === index ? val : item))
    )
  }

  const removeAt = (index: number) => {
    const next = props.values.filter((_, idx) => idx !== index)
    props.onChange(next.length > 0 ? next : [""])
  }

  return (
    <div class="space-y-2">
      <For each={props.values}>
        {(line, i) => (
          <div class="flex items-center gap-2">
            <TextInput
              value={line}
              onValueChange={(val) => updateAt(i(), val)}
              placeholder={`Highlight #${i() + 1}`}
              class="flex-1"
            />
            <Button
              type="button"
              variant="destructive"
              onClick={() => removeAt(i())}
              class="h-[42px] shrink-0 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-rose-300 hover:bg-rose-500/20"
              title="Remove"
            >
              <TrashIcon size={13} />
            </Button>
          </div>
        )}
      </For>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => props.onChange([...props.values, ""])}
        class="rounded-xl border-white/10 bg-white/5 px-3 text-xs text-slate-200 hover:bg-white/10"
      >
        <PlusIcon size={13} />
        Add highlight
      </Button>
    </div>
  )
}

export function ImageUpload(props: {
  value: string
  onChange: (url: string) => void
  folder?: string
  variant?: "cover" | "avatar"
  title?: string
  description?: string
}) {
  const [uploading, setUploading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  const handleFile = async (file: File) => {
    setUploading(true)
    setError(null)
    try {
      const res = await uploadAdminImage(file, props.folder)
      props.onChange(res.url)
    } catch (err) {
      setError(getErrorMessage(err, "Upload failed"))
    } finally {
      setUploading(false)
    }
  }

  const previewUrl = () => {
    if (props.variant === "avatar") {
      return resolveProfileAvatarUrl(props.value)
    }
    return props.value ? resolveAssetUrl(props.value) : null
  }

  const isAvatar = () => props.variant === "avatar"

  return (
    <Dropzone
      previewUrl={previewUrl()}
      uploading={uploading()}
      error={error()}
      variant={props.variant ?? "cover"}
      title={isAvatar() ? undefined : props.title}
      description={
        isAvatar()
          ? undefined
          : (props.description ??
            "PNG, JPG, WebP, GIF, SVG · Auto-compressed to WebP · Max 5 MB")
      }
      onFileSelect={(file) => void handleFile(file)}
      onRemove={
        isAvatar()
          ? undefined
          : () => {
              setError(null)
              props.onChange("")
            }
      }
    />
  )
}

export function AiAssistBar(props: {
  fieldType: AiFieldType
  lang: Language
  value: string
  otherValue?: string
  context?: () => Record<string, string | string[] | undefined>
  onResult: (text: string) => void
  onStreaming?: (active: boolean) => void
}) {
  const [busy, setBusy] = createSignal<string | null>(null)
  const [error, setError] = createSignal<string | null>(null)

  const otherLang = (): Language => (props.lang === "en" ? "id" : "en")

  const runAction = async (mode: "improve" | "generate" | "translate") => {
    setBusy(mode)
    setError(null)
    props.onStreaming?.(true)
    try {
      const streamLive = (acc: string) => props.onResult(acc)
      const assistOpts = { onProgress: streamLive }
      let result = ""
      if (mode === "improve") {
        if (!props.value.trim()) throw new Error("Enter text first to improve.")
        result = await requestAiAssist(
          {
            action: "improve",
            text: props.value,
            lang: props.lang,
            fieldType: props.fieldType,
          },
          assistOpts
        )
      } else if (mode === "generate") {
        result = await requestAiAssist(
          {
            action: "generate",
            fieldType: props.fieldType,
            lang: props.lang,
            context: props.context?.(),
          },
          assistOpts
        )
      } else {
        const source = props.otherValue?.trim()
        if (!source) {
          throw new Error(
            `Fill in ${otherLang().toUpperCase()} text first to translate.`
          )
        }
        result = await requestAiAssist(
          {
            action: "translate",
            text: source,
            fromLang: otherLang(),
            toLang: props.lang,
            fieldType: props.fieldType,
          },
          assistOpts
        )
      }
      props.onResult(result)
    } catch (err) {
      setError(getErrorMessage(err, "AI assist failed"))
    } finally {
      props.onStreaming?.(false)
      setBusy(null)
    }
  }

  return (
    <div class="flex flex-wrap items-center gap-1.5">
      <Button
        type="button"
        size="xs"
        disabled={busy() !== null}
        onClick={() => void runAction("improve")}
        class="border-indigo-400/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
      >
        <Show when={busy() === "improve"} fallback={<SparklesIcon size={11} />}>
          <SpinnerIcon size={11} />
        </Show>
        {busy() === "improve" ? "Improving…" : "Improve"}
      </Button>
      <Button
        type="button"
        size="xs"
        disabled={busy() !== null}
        onClick={() => void runAction("generate")}
        class="border-cyan-400/30 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20"
      >
        <Show when={busy() === "generate"}>
          <SpinnerIcon size={11} />
        </Show>
        {busy() === "generate" ? "Generating…" : "Generate"}
      </Button>
      <Show when={props.otherValue !== undefined}>
        <Button
          type="button"
          size="xs"
          disabled={busy() !== null}
          onClick={() => void runAction("translate")}
          class="border-emerald-400/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
        >
          <Show when={busy() === "translate"}>
            <SpinnerIcon size={11} />
          </Show>
          {busy() === "translate"
            ? "Translating…"
            : `From ${otherLang().toUpperCase()}`}
        </Button>
      </Show>
      <Show when={error()}>
        {(err) => <span class="text-[11px] text-rose-400">{err()}</span>}
      </Show>
    </div>
  )
}

export function RichEditor(props: {
  value: string
  onChange: (html: string) => void
  streaming?: boolean
}) {
  const [preview, setPreview] = createSignal(false)
  const [uploading, setUploading] = createSignal(false)
  let textareaRef: HTMLTextAreaElement | undefined

  createEffect(
    () => ({
      html: props.value,
      streaming: props.streaming,
      isPreview: preview(),
    }),
    ({ html, streaming, isPreview }) => {
      const el = textareaRef
      if (!el || isPreview) return
      if (el.value === html) return
      const stickToBottom =
        streaming || el.scrollHeight - el.scrollTop - el.clientHeight < 48
      el.value = html
      if (stickToBottom) {
        el.scrollTop = el.scrollHeight
      }
    }
  )

  const wrapSelection = (
    before: string,
    after: string,
    placeholder: string
  ) => {
    const el = textareaRef
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = props.value.slice(start, end) || placeholder
    const next =
      props.value.slice(0, start) +
      before +
      selected +
      after +
      props.value.slice(end)
    props.onChange(next)
  }

  const insertImage = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const res = await uploadAdminImage(file)
      wrapSelection(`<img src="${res.url}" alt="`, '" />', "image")
    } finally {
      setUploading(false)
      input.value = ""
    }
  }

  return (
    <div class="overflow-hidden rounded-xl border border-white/10 bg-slate-900/80">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900 px-3 py-2">
        <div class="flex flex-wrap items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => wrapSelection("<h2>", "</h2>\n", "Heading")}
          >
            H2
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => wrapSelection("<h3>", "</h3>\n", "Subheading")}
          >
            H3
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => wrapSelection("<p>", "</p>\n", "Paragraph")}
          >
            P
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            class="font-bold"
            onClick={() => wrapSelection("<strong>", "</strong>", "bold text")}
          >
            B
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            class="italic"
            onClick={() => wrapSelection("<em>", "</em>", "italic")}
          >
            I
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            class="font-mono"
            onClick={() => wrapSelection("<code>", "</code>", "code")}
          >
            &lt;/&gt;
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              wrapSelection("<ul>\n  <li>", "</li>\n</ul>\n", "List item")
            }
          >
            List
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() =>
              wrapSelection(
                '<a href="https://" target="_blank">',
                "</a>",
                "link"
              )
            }
          >
            Link
          </Button>
          <label class="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-white/10">
            {uploading() ? "Uploading…" : "Image"}
            <input
              type="file"
              accept="image/*"
              class="hidden"
              disabled={uploading()}
              onChange={(e) => void insertImage(e)}
            />
          </label>
        </div>

        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => setPreview((v) => !v)}
          class="border-white/10 bg-white/5 text-slate-300"
        >
          {preview() ? "Edit HTML" : "Preview"}
        </Button>
      </div>

      <Show
        when={!preview()}
        fallback={
          <div class="admin-prose min-h-[260px] p-4" innerHTML={props.value} />
        }
      >
        <textarea
          ref={(el) => {
            textareaRef = el
          }}
          rows={12}
          value={props.value}
          onInput={(e) => props.onChange(e.currentTarget.value)}
          placeholder="<p>Write your article in HTML...</p>"
          class="w-full bg-transparent p-3.5 font-mono text-sm text-slate-100 outline-none"
        />
      </Show>
    </div>
  )
}
