import defaultProfileAvatar from "../assets/profile.webp"

/** Default portrait when profile avatar is missing or fails to load (bundled WebP). */
export const DEFAULT_PROFILE_AVATAR = defaultProfileAvatar

function getAssetOrigin(): string {
  const baseUrl =
    typeof import.meta.env?.VITE_API_BASE_URL === "string" &&
    import.meta.env.VITE_API_BASE_URL.trim().length > 0
      ? import.meta.env.VITE_API_BASE_URL
      : "http://localhost:6756"

  const origin =
    typeof import.meta.env?.VITE_API_ORIGIN === "string" &&
    import.meta.env.VITE_API_ORIGIN.trim().length > 0
      ? import.meta.env.VITE_API_ORIGIN
      : baseUrl

  return origin.replace(/\/$/, "")
}

/** Resolve relative /uploads/... or external asset URLs for API-hosted files. */
export function resolveAssetUrl(path: string | null | undefined): string {
  if (!path) return ""
  if (/^https?:\/\//i.test(path) || path.startsWith("data:")) return path
  const origin = getAssetOrigin()
  if (origin && path.startsWith("/")) return `${origin}${path}`
  return path
}

/** Profile hero / admin avatar URL with bundled default fallback. */
export function resolveProfileAvatarUrl(
  path: string | null | undefined
): string {
  return resolveAssetUrl(path) || DEFAULT_PROFILE_AVATAR
}
