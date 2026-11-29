import {
  createContext,
  createSignal,
  onSettled,
  useContext,
  type Accessor,
  type ParentComponent,
} from "solid-js"
import type { AdminUser } from "@repo/libs"
import {
  fetchCurrentAdmin,
  logoutAdmin,
  startAdminLogin,
  verifyAdminLogin,
} from "../lib/api.ts"

export interface AuthContextValue {
  user: Accessor<AdminUser | null>
  loading: Accessor<boolean>
  startLogin: (email: string, password: string) => Promise<string>
  verifyLogin: (challengeId: string, code: string) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue>()

export const AuthProvider: ParentComponent = (props) => {
  const [user, setUser] = createSignal<AdminUser | null>(null)
  const [loading, setLoading] = createSignal(true)

  const refresh = async () => {
    setLoading(true)
    try {
      const me = await fetchCurrentAdmin()
      setUser(me)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  onSettled(() => {
    void refresh()
  })

  const startLogin = async (email: string, password: string) => {
    const res = await startAdminLogin(email, password)
    return res.challengeId
  }

  const verifyLogin = async (challengeId: string, code: string) => {
    const me = await verifyAdminLogin(challengeId, code)
    setUser(me)
  }

  const logout = async () => {
    try {
      await logoutAdmin()
    } finally {
      setUser(null)
    }
  }

  return (
    <AuthContext
      value={{
        user,
        loading,
        startLogin,
        verifyLogin,
        logout,
        refresh,
      }}
    >
      {props.children}
    </AuthContext>
  )
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}
