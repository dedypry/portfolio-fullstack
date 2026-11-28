import {
  createContext,
  createEffect,
  createSignal,
  useContext,
  type Accessor,
  type ParentComponent,
} from "solid-js"

export type Theme = "dark" | "light"

const STORAGE_KEY = "dedypry:theme"

export interface ThemeContextValue {
  theme: Accessor<Theme>
  toggleTheme: () => void
  setTheme: (next: Theme) => void
}

export const ThemeContext = createContext<ThemeContextValue>()

function resolveInitialTheme(): Theme {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === "light" || saved === "dark") return saved
  }
  return "dark"
}

export const ThemeProvider: ParentComponent = (props) => {
  const [theme, setTheme] = createSignal<Theme>(resolveInitialTheme())

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"))
  }

  createEffect(
    () => theme(),
    (current) => {
      if (typeof document !== "undefined") {
        const root = document.documentElement
        if (current === "light") {
          root.classList.add("theme-light")
        } else {
          root.classList.remove("theme-light")
        }
      }
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, current)
      }
    }
  )

  return (
    <ThemeContext
      value={{
        theme,
        toggleTheme,
        setTheme,
      }}
    >
      {props.children}
    </ThemeContext>
  )
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext)
}
