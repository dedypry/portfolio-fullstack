import { Navigate } from "@solidjs/router"
import { PageLoader } from "../../components/page-loader"
import { createApiClient } from "@repo/api"
import type { AxiosInstance } from "axios"
import {
  Show,
  createContext,
  createSignal,
  onMount,
  useContext,
  type Accessor,
  type JSX,
  type Setter,
} from "solid-js"

export type AuthMeBrand = {
  id: string
  name: string
  slug: string
  logoUrl: string | null
  currency?: string
}

export type AuthMeUser = {
  id: string
  email: string
  phone: string | null
  userTypes: Array<"admin" | "partner" | "client">
  brandId?: string | null
  activeBrand?: AuthMeBrand | null
  profile: {
    id: string
    fullName: string
    avatarUrl: string | null
  } | null
}

type AuthContextValue = {
  user: Accessor<AuthMeUser | null>
  setUser: Setter<AuthMeUser | null>
}

const AuthContext = createContext<AuthContextValue>()

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthGuard>")
  }
  return ctx
}

export type AuthGuardProps = {
  token: string | null | (() => string | null)
  api?: AxiosInstance
  meEndpoint?: string
  redirectTo?: string
  fallback?: JSX.Element
  onUserLoaded?: (user: AuthMeUser) => void
  onUnauthorized?: () => void
  children: JSX.Element
}

export default function AuthGuard(props: AuthGuardProps) {
  const [user, setUser] = createSignal<AuthMeUser | null>(null)
  const [isChecking, setIsChecking] = createSignal(true)
  const [hasError, setHasError] = createSignal(false)

  const resolvedToken = () =>
    typeof props.token === "function" ? props.token() : props.token

  const apiClient = () =>
    props.api ??
    createApiClient({
      getToken: resolvedToken,
      onUnauthorized: props.onUnauthorized,
    })

  onMount(async () => {
    const token = resolvedToken()
    if (!token) {
      setIsChecking(false)
      return
    }

    try {
      const endpoint = props.meEndpoint ?? "/auth/me"
      const { data } = await apiClient().get<{
        success: true
        data: AuthMeUser
      }>(endpoint)
      setUser(data.data)
      props.onUserLoaded?.(data.data)
    } catch {
      setHasError(true)
      setUser(null)
      props.onUnauthorized?.()
    } finally {
      setIsChecking(false)
    }
  })

  const redirectPath = () => props.redirectTo ?? "/login"

  const defaultFallback = (
    <PageLoader
      title="KainMart"
      subtitle="Memeriksa sesi pengguna..."
    />
  )

  return (
    <Show when={resolvedToken()} fallback={<Navigate href={redirectPath()} />}>
      <Show when={!isChecking()} fallback={props.fallback ?? defaultFallback}>
        <Show
          when={!hasError() && user()}
          fallback={<Navigate href={redirectPath()} />}
        >
          <AuthContext.Provider value={{ user, setUser }}>
            {props.children}
          </AuthContext.Provider>
        </Show>
      </Show>
    </Show>
  )
}

export { AuthGuard }
