import {
  createContext,
  createSignal,
  onSettled,
  useContext,
  type Accessor,
  type ParentComponent,
} from "solid-js"
import type { AdminProfile, Language } from "@repo/libs"
import { fetchAdminProfile, saveAdminProfile } from "../../lib/api.ts"

interface ProfileContextValue {
  profile: Accessor<AdminProfile | null>
  loading: Accessor<boolean>
  headerLang: Accessor<Language>
  setHeaderLang: (lang: Language) => void
  refresh: () => Promise<void>
  updateMedia: (patch: {
    avatarUrl?: string
    coverUrl?: string
  }) => Promise<void>
  toggleAvailable: () => Promise<void>
  availabilitySaving: Accessor<boolean>
}

export const ProfileContext = createContext<ProfileContextValue>()

function toSavePayload(p: AdminProfile) {
  return {
    name: p.name,
    initials: p.initials,
    email: p.email,
    phone: p.phone,
    location: p.location,
    linkedin: p.linkedin,
    github: p.github,
    avatarUrl: p.avatarUrl ?? "",
    coverUrl: p.coverUrl ?? "",
    available: p.available,
    translations: p.translations,
  }
}

export const ProfileProvider: ParentComponent = (props) => {
  const [profile, setProfile] = createSignal<AdminProfile | null>(null)
  const [loading, setLoading] = createSignal(true)
  const [headerLang, setHeaderLang] = createSignal<Language>("en")
  const [availabilitySaving, setAvailabilitySaving] = createSignal(false)

  const refresh = async () => {
    setLoading(true)
    try {
      const prof = await fetchAdminProfile()
      setProfile(prof)
    } catch {
      setProfile(null)
    } finally {
      setLoading(false)
    }
  }

  onSettled(() => {
    void refresh()
  })

  const updateMedia = async (patch: {
    avatarUrl?: string
    coverUrl?: string
  }) => {
    const current = profile()
    if (!current) return
    try {
      const saved = await saveAdminProfile({
        ...toSavePayload(current),
        ...patch,
      })
      setProfile(saved)
    } catch {
      await refresh()
    }
  }

  const toggleAvailable = async () => {
    const current = profile()
    if (!current || availabilitySaving()) return
    setAvailabilitySaving(true)
    const next = !current.available
    setProfile({ ...current, available: next })
    try {
      const saved = await saveAdminProfile({
        ...toSavePayload(current),
        available: next,
      })
      setProfile(saved)
    } catch {
      setProfile(current)
      await refresh()
    } finally {
      setAvailabilitySaving(false)
    }
  }

  const value: ProfileContextValue = {
    profile,
    loading,
    headerLang,
    setHeaderLang,
    refresh,
    updateMedia,
    toggleAvailable,
    availabilitySaving,
  }

  return <ProfileContext value={value}>{props.children}</ProfileContext>
}

export function useProfileContext(): ProfileContextValue {
  const ctx = useContext(ProfileContext)
  if (!ctx) {
    throw new Error("useProfileContext must be used within ProfileProvider")
  }
  return ctx
}
