import { cn } from "@repo/ui/lib/utils"
import { ImagePlus, Star, Trash2, Upload } from "lucide-solid"
import { For, Show, createSignal } from "solid-js"

export type DropZoneImage = {
  id: string
  url: string
  isCover?: boolean
}

export type DropZoneProps = {
  images: DropZoneImage[]
  maxFiles?: number
  accept?: string
  title?: string
  helperText?: string
  error?: string | null
  showCoverControl?: boolean
  badgeLabel?: string
  onFilesSelected: (files: FileList | null) => void
  onSetCover?: (id: string) => void
  onRemove?: (id: string) => void
  class?: string
}

export function DropZone(props: DropZoneProps) {
  const [isDragOver, setIsDragOver] = createSignal(false)

  const maxFiles = () => props.maxFiles ?? 5
  const accept = () => props.accept ?? "image/png, image/jpeg, image/webp"
  const title = () => props.title ?? "Foto Produk"
  const showCoverControl = () => props.showCoverControl ?? true
  const badgeLabel = () => props.badgeLabel ?? "WEBP"
  const isFull = () => props.images.length >= maxFiles()

  const isSingle = () => maxFiles() === 1

  return (
    <div class={cn("rounded-lg border bg-card p-5 shadow-xs space-y-4", props.class)}>
      <div class="flex items-center justify-between border-b pb-2">
        <h3 class="font-bold text-sm text-foreground flex items-center gap-2">
          <ImagePlus class="size-4 text-primary" />{" "}
          {isSingle() ? title() : `${title()} (Max ${maxFiles()} Gambar)`}
        </h3>
        <Show when={!isSingle()}>
          <span class="text-xs font-semibold text-muted-foreground">
            {props.images.length} / {maxFiles()} Foto Ter-upload
          </span>
        </Show>
      </div>

      {/* Dropzone Area */}
      <Show when={!(isSingle() && isFull())}>
        <div
          onDragOver={(e) => {
            e.preventDefault()
            if (!isFull()) setIsDragOver(true)
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setIsDragOver(false)
            if (!isFull()) {
              props.onFilesSelected(e.dataTransfer?.files ?? null)
            }
          }}
          class={cn(
            "relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg text-center transition-all",
            isSingle() && "p-4",
            isDragOver()
              ? "border-primary bg-primary/5"
              : "border-border/80 hover:border-primary/50 bg-muted/20",
            isFull() && "opacity-60 cursor-not-allowed",
          )}
        >
          <input
            type="file"
            accept={accept()}
            multiple={maxFiles() > 1}
            disabled={isFull()}
            onChange={(e) => {
              props.onFilesSelected(e.currentTarget.files)
              e.currentTarget.value = ""
            }}
            class="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />
          <div class="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
            <Upload class="size-5" />
          </div>
          <p class="font-bold text-xs text-foreground">
            Tarik &amp; Letakkan foto di sini, atau{" "}
            <span class="text-primary hover:underline">Pilih File</span>
          </p>
          <p class="text-[11px] text-muted-foreground mt-1">
            {props.helperText ?? (
              <>
                Format JPG, PNG, WEBP. Otomatis dikompresi &amp; diubah ke format{" "}
                <span class="font-bold text-primary">.WebP</span>.
              </>
            )}
          </p>
        </div>
      </Show>

      <Show when={props.error}>
        <p class="text-xs text-destructive font-semibold">{props.error}</p>
      </Show>

      {/* Single Image Preview */}
      <Show when={isSingle() && props.images.length > 0}>
        <div class="flex items-center justify-between gap-3 rounded-lg border bg-background p-2.5">
          <div class="flex items-center gap-3 min-w-0">
            <img
              src={props.images[0]?.url}
              alt="Preview"
              class="size-14 rounded-md border object-cover bg-muted shrink-0"
            />
            <div class="min-w-0">
              <p class="text-xs font-semibold text-foreground truncate">
                {title()} terpasang
              </p>
              <Show when={badgeLabel()}>
                <span class="inline-block mt-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono text-[10px] font-semibold">
                  {badgeLabel()}
                </span>
              </Show>
            </div>
          </div>
          <Show when={props.onRemove}>
            <button
              type="button"
              onClick={() => props.onRemove?.(props.images[0]!.id)}
              class="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
            >
              <Trash2 class="size-3.5" /> Hapus
            </button>
          </Show>
        </div>
      </Show>

      {/* Uploaded Images Preview Grid (Multi-image) */}
      <Show when={!isSingle() && props.images.length > 0}>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-5 pt-2">
          <For each={props.images}>
            {(img) => (
              <div
                class={cn(
                  "relative flex flex-col justify-between rounded-lg border bg-background p-2 transition-all group",
                  img.isCover
                    ? "border-primary ring-2 ring-primary/20 shadow-xs"
                    : "border-border",
                )}
              >
                <div class="relative aspect-square w-full rounded-md overflow-hidden bg-muted mb-2">
                  <img src={img.url} alt="Preview" class="size-full object-cover" />
                  <Show when={badgeLabel()}>
                    <span class="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-black/60 text-white font-mono text-[9px]">
                      {badgeLabel()}
                    </span>
                  </Show>
                  <Show when={showCoverControl() && img.isCover}>
                    <span class="absolute top-1 right-1 px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground font-bold text-[9px] flex items-center gap-0.5 shadow-xs">
                      <Star class="size-2.5 fill-current" /> Cover
                    </span>
                  </Show>
                </div>

                <div class="flex items-center justify-between pt-1">
                  <Show when={showCoverControl() && props.onSetCover} fallback={<span />}>
                    <button
                      type="button"
                      onClick={() => props.onSetCover?.(img.id)}
                      class={cn(
                        "text-[10px] font-bold px-2 py-1 rounded-md transition-all",
                        img.isCover
                          ? "bg-primary/20 text-primary"
                          : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary",
                      )}
                    >
                      {img.isCover ? "Cover Utama" : "Jadikan Cover"}
                    </button>
                  </Show>
                  <Show when={props.onRemove}>
                    <button
                      type="button"
                      onClick={() => props.onRemove?.(img.id)}
                      class="p-1 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                    >
                      <Trash2 class="size-3.5" />
                    </button>
                  </Show>
                </div>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}
