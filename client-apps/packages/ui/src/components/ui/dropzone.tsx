import { Show, createSignal } from "solid-js"
import { cn } from "../../lib/utils.ts"

export interface DropzoneProps {
  previewUrl?: string | null
  onFileSelect: (file: File) => void | Promise<void>
  onRemove?: () => void
  accept?: string
  maxSizeBytes?: number
  variant?: "cover" | "avatar"
  uploading?: boolean
  disabled?: boolean
  error?: string | null
  title?: string
  description?: string
  class?: string
}

const DEFAULT_MAX_BYTES = 5 * 1024 * 1024

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024)
    return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`
  }
  return `${Math.round(bytes / 1024)} KB`
}

function matchesAccept(file: File, accept: string): boolean {
  const tokens = accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
  if (tokens.length === 0 || tokens.includes("*/*")) return true

  const mime = file.type.toLowerCase()
  const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`

  return tokens.some((token) => {
    if (token.endsWith("/*")) {
      const prefix = token.slice(0, -1)
      return mime.startsWith(prefix)
    }
    if (token.startsWith(".")) {
      return ext === token
    }
    return mime === token
  })
}

export function Dropzone(props: DropzoneProps) {
  const [dragging, setDragging] = createSignal(false)
  const [localError, setLocalError] = createSignal<string | null>(null)
  let inputRef: HTMLInputElement | undefined
  let dragDepth = 0

  const accept = () => props.accept ?? "image/*"
  const maxBytes = () => props.maxSizeBytes ?? DEFAULT_MAX_BYTES
  const variant = () => props.variant ?? "cover"
  const isDisabled = () => Boolean(props.disabled || props.uploading)
  const displayError = () => localError() ?? props.error ?? null

  const openPicker = () => {
    if (isDisabled()) return
    inputRef?.click()
  }

  const processFile = (file: File | undefined) => {
    if (!file || isDisabled()) return
    setLocalError(null)

    if (!matchesAccept(file, accept())) {
      setLocalError("Unsupported file format. Please choose an image file.")
      return
    }
    if (file.size > maxBytes()) {
      setLocalError(`File exceeds the ${formatBytes(maxBytes())} size limit.`)
      return
    }

    void props.onFileSelect(file)
  }

  const handleInputChange = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ""
    processFile(file)
  }

  const handleDragEnter = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isDisabled()) return
    dragDepth += 1
    setDragging(true)
  }

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = isDisabled() ? "none" : "copy"
    }
  }

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepth = Math.max(0, dragDepth - 1)
    if (dragDepth === 0) {
      setDragging(false)
    }
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragDepth = 0
    setDragging(false)
    if (isDisabled()) return
    const file = e.dataTransfer?.files?.[0]
    processFile(file)
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      openPicker()
    }
  }

  const handleRemove = (e: MouseEvent) => {
    e.stopPropagation()
    setLocalError(null)
    props.onRemove?.()
  }

  return (
    <div class={cn("space-y-2", props.class)}>
      <input
        ref={(el) => {
          inputRef = el
        }}
        type="file"
        accept={accept()}
        disabled={isDisabled()}
        onChange={handleInputChange}
        class="hidden"
      />

      <div
        role="button"
        tabindex={isDisabled() ? -1 : 0}
        aria-disabled={isDisabled() ? "true" : undefined}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        class={cn(
          "group relative overflow-hidden rounded-2xl border transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60",
          props.previewUrl
            ? "border-white/10 bg-slate-900/60 hover:border-indigo-400/40"
            : "border-dashed border-white/15 bg-slate-900/45 hover:border-indigo-400/50 hover:bg-indigo-500/[0.04]",
          dragging() &&
            "border-solid border-indigo-400 bg-indigo-500/10 ring-4 ring-indigo-500/15",
          isDisabled() ? "cursor-not-allowed opacity-70" : "cursor-pointer"
        )}
      >
        <Show
          when={props.previewUrl}
          fallback={
            <div class="flex flex-col items-center justify-center px-6 py-8 text-center">
              <div
                class={cn(
                  "mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-300 transition-transform duration-200 group-hover:scale-105",
                  dragging() && "scale-110 bg-indigo-500/20 text-indigo-200"
                )}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
                  <path d="M12 12v9" />
                  <path d="m16 16-4-4-4 4" />
                </svg>
              </div>

              <p class="text-sm font-medium text-slate-200">
                {props.title ?? "Drop your image here, or browse"}
              </p>
              <p class="mt-1 text-xs text-slate-400">
                {props.description ??
                  `PNG, JPG, WebP, GIF, SVG · Max ${formatBytes(maxBytes())}`}
              </p>
            </div>
          }
        >
          {(url) => (
            <Show
              when={variant() === "avatar"}
              fallback={
                <div class="relative h-52 w-full">
                  <img
                    src={url()}
                    alt="Uploaded preview"
                    class="h-full w-full object-cover"
                  />
                  <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                  <div class="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
                    <span class="rounded-full border border-white/15 bg-slate-950/70 px-2.5 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md">
                      Drag &amp; drop or click to replace
                    </span>
                    <div class="flex items-center gap-2">
                      <span class="rounded-xl border border-white/15 bg-slate-950/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition group-hover:border-indigo-400/50">
                        Replace
                      </span>
                      <Show when={props.onRemove}>
                        <button
                          type="button"
                          onClick={handleRemove}
                          class="rounded-xl border border-rose-500/35 bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-200 backdrop-blur-md transition hover:bg-rose-500/35"
                        >
                          Remove
                        </button>
                      </Show>
                    </div>
                  </div>
                </div>
              }
            >
              <div class="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <div class="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-slate-950">
                  <img
                    src={url()}
                    alt="Avatar preview"
                    class="h-full w-full object-cover object-top"
                  />
                </div>

                <div class="min-w-0 flex-1 space-y-2">
                  <div class="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                    <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Photo uploaded
                  </div>
                  <p class="text-xs text-slate-400">
                    Drag &amp; drop a new image here or choose a file to replace.
                  </p>
                  <div class="flex flex-wrap items-center gap-2 pt-0.5">
                    <span class="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition group-hover:border-indigo-400/40 group-hover:bg-indigo-500/10">
                      Replace photo
                    </span>
                    <Show when={props.onRemove}>
                      <button
                        type="button"
                        onClick={handleRemove}
                        class="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
                      >
                        Remove
                      </button>
                    </Show>
                  </div>
                </div>
              </div>
            </Show>
          )}
        </Show>

        <Show when={dragging()}>
          <div class="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs">
            <div class="rounded-xl border border-indigo-400/50 bg-indigo-500/20 px-4 py-2 text-xs font-semibold text-indigo-100 shadow-lg">
              {props.previewUrl ? "Drop to replace image" : "Drop to upload"}
            </div>
          </div>
        </Show>

        <Show when={props.uploading}>
          <div class="absolute inset-0 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm">
            <div class="flex items-center gap-2.5 rounded-xl border border-white/15 bg-slate-900/90 px-4 py-2.5 text-xs font-medium text-slate-100 shadow-xl">
              <svg
                class="h-4 w-4 animate-spin text-indigo-400"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="3"
                />
                <path
                  class="opacity-85"
                  fill="currentColor"
                  d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4z"
                />
              </svg>
              Uploading &amp; optimizing…
            </div>
          </div>
        </Show>
      </div>

      <Show when={displayError()}>
        {(err) => <p class="text-xs text-rose-400">{err()}</p>}
      </Show>
    </div>
  )
}

export const DropZone = Dropzone
export type DropZoneProps = DropzoneProps
