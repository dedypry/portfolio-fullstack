import type { JSX } from "@solidjs/web"
import { For, Show, createSignal, type ParentComponent } from "solid-js"
import { resolveAssetUrl, type AiFieldType, type Language } from "@repo/libs"
import { Badge, Button, Dropzone, TextInput } from "@repo/ui"
import { getErrorMessage, requestAiAssist, uploadAdminImage } from "../lib/api.ts"
import { PlusIcon, SparklesIcon, TrashIcon } from "./Icons.tsx"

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
}> = (props) => {
  return (
    <section class="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <Show when={props.title || props.actions}>
        <div class="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <Show when={props.title}>
              <h2 class="text-base font-semibold text-white">{props.title}</h2>
            </Show>
            <Show when={props.description}>
              <p class="mt-0.5 text-xs text-slate-400">{props.description}</p>
            </Show>
          </div>
          {props.actions}
        </div>
      </Show>
      <div class="space-y-4">{props.children}</div>
    </section>
  )
}

export const FormField: ParentComponent<{
  label: string
  hint?: string
  actions?: JSX.Element
}> = (props) => {
  return (
    <div>
      <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label class="text-xs font-medium text-slate-300">{props.label}</label>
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
    <div class="inline-flex rounded-xl border border-white/10 bg-slate-900 p-1">
      <button
        type="button"
        onClick={() => props.onChange("en")}
        class={[
          "rounded-lg px-3 py-1 text-xs font-semibold transition",
          props.active === "en"
            ? "bg-indigo-500 text-white"
            : "text-slate-400 hover:text-white",
        ]}
      >
        English (EN)
      </button>
      <button
        type="button"
        onClick={() => props.onChange("id")}
        class={[
          "rounded-lg px-3 py-1 text-xs font-semibold transition",
          props.active === "id"
            ? "bg-indigo-500 text-white"
            : "text-slate-400 hover:text-white",
        ]}
      >
        Indonesia (ID)
      </button>
    </div>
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
                <button
                  type="button"
                  onClick={() =>
                    props.onChange(props.values.filter((_, idx) => idx !== i()))
                  }
                  class="text-indigo-300 transition hover:text-white"
                >
                  ×
                </button>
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
    props.onChange(props.values.map((item, idx) => (idx === index ? val : item)))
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

  return (
    <Dropzone
      previewUrl={props.value ? resolveAssetUrl(props.value) : null}
      uploading={uploading()}
      error={error()}
      variant={props.variant ?? "cover"}
      title={props.title}
      description={
        props.description ??
        "PNG, JPG, WebP, GIF, SVG · Auto-compressed to WebP · Max 5 MB"
      }
      onFileSelect={(file) => void handleFile(file)}
      onRemove={() => {
        setError(null)
        props.onChange("")
      }}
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
}) {
  const [busy, setBusy] = createSignal<string | null>(null)
  const [error, setError] = createSignal<string | null>(null)

  const otherLang = (): Language => (props.lang === "en" ? "id" : "en")

  const runAction = async (mode: "improve" | "generate" | "translate") => {
    setBusy(mode)
    setError(null)
    try {
      let result = ""
      if (mode === "improve") {
        if (!props.value.trim()) throw new Error("Enter text first to improve.")
        result = await requestAiAssist({
          action: "improve",
          text: props.value,
          lang: props.lang,
          fieldType: props.fieldType,
        })
      } else if (mode === "generate") {
        result = await requestAiAssist({
          action: "generate",
          fieldType: props.fieldType,
          lang: props.lang,
          context: props.context?.(),
        })
      } else {
        const source = props.otherValue?.trim()
        if (!source) {
          throw new Error(
            `Fill in ${otherLang().toUpperCase()} text first to translate.`
          )
        }
        result = await requestAiAssist({
          action: "translate",
          text: source,
          fromLang: otherLang(),
          toLang: props.lang,
          fieldType: props.fieldType,
        })
      }
      props.onResult(result)
    } catch (err) {
      setError(getErrorMessage(err, "AI assist failed"))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div class="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={busy() !== null}
        onClick={() => void runAction("improve")}
        class="inline-flex items-center gap-1 rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-2 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-50"
      >
        <SparklesIcon size={11} />
        {busy() === "improve" ? "Improving…" : "Improve"}
      </button>
      <button
        type="button"
        disabled={busy() !== null}
        onClick={() => void runAction("generate")}
        class="inline-flex items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2 py-1 text-[11px] font-medium text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
      >
        {busy() === "generate" ? "Generating…" : "Generate"}
      </button>
      <Show when={props.otherValue !== undefined}>
        <button
          type="button"
          disabled={busy() !== null}
          onClick={() => void runAction("translate")}
          class="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
        >
          {busy() === "translate"
            ? "Translating…"
            : `From ${otherLang().toUpperCase()}`}
        </button>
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
}) {
  const [preview, setPreview] = createSignal(false)
  const [uploading, setUploading] = createSignal(false)
  let textareaRef: HTMLTextAreaElement | undefined

  const wrapSelection = (before: string, after: string, placeholder: string) => {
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
          <button
            type="button"
            onClick={() => wrapSelection("<h2>", "</h2>\n", "Heading")}
            class="rounded-lg px-2 py-1 text-xs font-medium text-slate-300 hover:bg-white/10"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("<h3>", "</h3>\n", "Subheading")}
            class="rounded-lg px-2 py-1 text-xs font-medium text-slate-300 hover:bg-white/10"
          >
            H3
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("<p>", "</p>\n", "Paragraph")}
            class="rounded-lg px-2 py-1 text-xs font-medium text-slate-300 hover:bg-white/10"
          >
            P
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("<strong>", "</strong>", "bold text")}
            class="rounded-lg px-2 py-1 text-xs font-bold text-slate-300 hover:bg-white/10"
          >
            B
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("<em>", "</em>", "italic")}
            class="rounded-lg px-2 py-1 text-xs italic text-slate-300 hover:bg-white/10"
          >
            I
          </button>
          <button
            type="button"
            onClick={() => wrapSelection("<code>", "</code>", "code")}
            class="rounded-lg px-2 py-1 font-mono text-xs text-slate-300 hover:bg-white/10"
          >
            &lt;/&gt;
          </button>
          <button
            type="button"
            onClick={() =>
              wrapSelection("<ul>\n  <li>", "</li>\n</ul>\n", "List item")
            }
            class="rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-white/10"
          >
            List
          </button>
          <button
            type="button"
            onClick={() =>
              wrapSelection('<a href="https://" target="_blank">', "</a>", "link")
            }
            class="rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-white/10"
          >
            Link
          </button>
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

        <button
          type="button"
          onClick={() => setPreview((v) => !v)}
          class="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10"
        >
          {preview() ? "Edit HTML" : "Preview"}
        </button>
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
