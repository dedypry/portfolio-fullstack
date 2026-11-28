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
  loginAdmin,
  logoutAdmin,
} from "../lib/api.ts"

export interface AuthContextValue {
  user: Accessor<AdminUser | null>
  loading: Accessor<boolean>
  login: (email: string, password: string) => Promise<void>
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

  const login = async (email: string, password: string) => {
    const me = await loginAdmin(email, password)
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
        login,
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
