import {
  For,
  Show,
  createMemo,
  createSignal,
  type ParentComponent,
} from "solid-js"
import { Link, useRouter } from "@repo/libs"
import { Skeleton, cn } from "@repo/ui"
import {
  BriefcaseIcon,
  CalendarIcon,
  MapPinIcon,
  PencilIcon,
  UserIcon,
} from "../../components/Icons.tsx"
import { getErrorMessage, uploadAdminImage } from "../../lib/api.ts"
import { resolveAssetUrl, resolveProfileAvatarUrl } from "@repo/utils"
import { useProfileContext } from "./context.tsx"
import { PROFILE_NAV, profileTabIsActive } from "./paths.ts"

export const ProfileLayout: ParentComponent = (props) => {
  const router = useRouter()
  const {
    profile,
    loading,
    headerLang,
    updateMedia,
    toggleAvailable,
    availabilitySaving,
  } = useProfileContext()
  const [coverUploading, setCoverUploading] = createSignal(false)
  const [avatarUploading, setAvatarUploading] = createSignal(false)
  const [mediaError, setMediaError] = createSignal<string | null>(null)
  let coverInputRef: HTMLInputElement | undefined
  let avatarInputRef: HTMLInputElement | undefined

  const pathname = createMemo(() => router.pathname())

  const roleLabel = () => {
    const p = profile()
    if (!p?.translations) return "Role headline"
    const lang = headerLang()
    return (
      p.translations[lang]?.role ?? p.translations.en?.role ?? "Role headline"
    )
  }

  const coverSrc = () => {
    const url = profile()?.coverUrl
    return url?.trim() ? resolveAssetUrl(url) : ""
  }

  const handleCoverFile = async (file: File | undefined) => {
    if (!file) return
    setCoverUploading(true)
    setMediaError(null)
    try {
      const res = await uploadAdminImage(file, "profile")
      await updateMedia({ coverUrl: res.url })
    } catch (err) {
      setMediaError(getErrorMessage(err, "Failed to upload banner"))
    } finally {
      setCoverUploading(false)
    }
  }

  const handleAvatarFile = async (file: File | undefined) => {
    if (!file) return
    setAvatarUploading(true)
    setMediaError(null)
    try {
      const res = await uploadAdminImage(file, "profile")
      await updateMedia({ avatarUrl: res.url })
    } catch (err) {
      setMediaError(getErrorMessage(err, "Failed to upload profile photo"))
    } finally {
      setAvatarUploading(false)
    }
  }

  return (
    <Show
      when={!loading()}
      fallback={<Skeleton class="h-[28rem] w-full rounded-2xl" />}
    >
      <div class="relative overflow-hidden rounded-2xl border border-white/10 bg-[#25293c] shadow-xl shadow-black/25">
        <div class="relative h-48 sm:h-56">
          <Show
            when={coverSrc()}
            fallback={
              <div class="absolute inset-0 bg-gradient-to-r from-pink-500 via-rose-400 to-cyan-400" />
            }
          >
            {(src) => (
              <img
                src={src()}
                alt=""
                class="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </Show>
          <button
            type="button"
            disabled={coverUploading()}
            onClick={() => coverInputRef?.click()}
            class="absolute top-1/2 right-0 z-10 flex h-11 w-10 -translate-y-1/2 items-center justify-center rounded-l-lg bg-violet-600 text-white shadow-lg transition hover:bg-violet-500 focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Change profile banner"
            title="Change banner"
          >
            <PencilIcon size={18} />
          </button>
          <Show when={coverUploading()}>
            <div class="absolute inset-0 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm">
              <span class="text-xs font-medium text-white">
                Uploading banner…
              </span>
            </div>
          </Show>
        </div>

        <input
          ref={(el) => {
            coverInputRef = el
          }}
          type="file"
          accept="image/*"
          class="hidden"
          onChange={(e) => {
            const input = e.currentTarget
            const file = input.files?.[0]
            input.value = ""
            void handleCoverFile(file)
          }}
        />
        <input
          ref={(el) => {
            avatarInputRef = el
          }}
          type="file"
          accept="image/*"
          class="hidden"
          onChange={(e) => {
            const input = e.currentTarget
            const file = input.files?.[0]
            input.value = ""
            void handleAvatarFile(file)
          }}
        />

        <div class="relative bg-[#2f3349] px-3 pt-3 pb-4 sm:px-4">
          <div class="absolute -top-14 left-3 sm:-top-16 sm:left-4">
            <div class="relative h-[7.5rem] w-[7.5rem] overflow-hidden rounded-xl border-[5px] border-[#2f3349] bg-[#2f3349] shadow-lg sm:h-32 sm:w-32">
              <img
                src={resolveProfileAvatarUrl(profile()?.avatarUrl ?? "")}
                alt="Profile"
                class="h-full w-full object-cover object-top"
              />
              <Show when={avatarUploading()}>
                <div class="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-[10px] text-white">
                  Uploading…
                </div>
              </Show>
              <button
                type="button"
                disabled={avatarUploading()}
                onClick={() => avatarInputRef?.click()}
                class="absolute right-1.5 bottom-1.5 grid h-8 w-8 place-items-center rounded-lg border border-white/20 bg-violet-600 text-white shadow-md transition hover:bg-violet-500 focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:outline-none disabled:opacity-60"
                aria-label="Change profile photo"
                title="Change photo"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                  <path d="m15 5 4 4" />
                </svg>
              </button>
            </div>
          </div>

          <div class="flex flex-col gap-3 pt-[4.5rem] sm:flex-row sm:items-end sm:justify-between sm:pt-4 sm:pl-[8.25rem]">
            <div class="min-w-0 space-y-1.5">
              <h1 class="text-2xl font-semibold tracking-tight text-white sm:text-[1.65rem]">
                {profile()?.name || "Your name"}
              </h1>
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-400">
                <span class="inline-flex items-center gap-1.5">
                  <BriefcaseIcon size={15} class="shrink-0 text-slate-500" />
                  <span>{roleLabel()}</span>
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <MapPinIcon size={15} class="shrink-0 text-slate-500" />
                  <span class="max-w-[14rem] truncate sm:max-w-none">
                    {profile()?.location || "Location"}
                  </span>
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <CalendarIcon size={15} class="shrink-0 text-slate-500" />
                  <span class="max-w-[12rem] truncate sm:max-w-none">
                    {profile()?.email || "—"}
                  </span>
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!profile() || availabilitySaving()}
              onClick={() => void toggleAvailable()}
              class={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-lg border border-transparent px-3 py-2 text-sm font-medium text-white shadow-md transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-violet-300/70 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto ${
                profile()?.available ? "bg-violet-600" : "bg-slate-600"
              }`}
              title={
                profile()?.available
                  ? "Click to mark as not available"
                  : "Click to mark as open to work"
              }
              aria-pressed={profile()?.available ? "true" : "false"}
            >
              <UserIcon size={16} />
              {availabilitySaving()
                ? "Updating…"
                : profile()?.available
                  ? "Open to work"
                  : "Not available"}
            </button>
          </div>
        </div>

        <nav
          class="flex flex-wrap gap-1 border-t border-white/10 bg-[#2a2e3f] px-2 py-2 sm:px-3"
          aria-label="Profile sections"
        >
          <For each={PROFILE_NAV}>
            {(item) => (
              <Link
                href={item.href}
                class={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition outline-none",
                  profileTabIsActive(item.id, pathname())
                    ? "bg-violet-600 text-white shadow-sm"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
                aria-current={
                  profileTabIsActive(item.id, pathname()) ? "page" : undefined
                }
              >
                {item.label}
              </Link>
            )}
          </For>
        </nav>

        <Show when={mediaError()}>
          {(err) => (
            <p class="border-t border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 sm:px-4">
              {err()}
            </p>
          )}
        </Show>

        <div class="space-y-4 border-t border-white/[0.06] bg-[#25293c] px-3 py-4 sm:px-4">
          {props.children}
        </div>
      </div>
    </Show>
  )
}
