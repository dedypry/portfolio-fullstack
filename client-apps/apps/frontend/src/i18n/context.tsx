import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  useContext,
  type Accessor,
  type ParentComponent,
} from "solid-js"
import type { Language } from "@repo/libs/api"
import { frontendEn, type FrontendDictionary } from "./en.ts"
import { frontendId } from "./id.ts"

const STORAGE_KEY = "dedypry:locale"

export interface FrontendI18nContextValue {
  locale: Accessor<Language>
  setLocale: (next: Language) => void
  toggleLocale: () => void
  dict: Accessor<FrontendDictionary>
}

export const FrontendI18nContext = createContext<FrontendI18nContextValue>()

function resolveInitialLocale(): Language {
  if (typeof window !== "undefined") {
    const path = window.location.pathname
    if (path === "/id" || path.startsWith("/id/")) return "id"
    if (path === "/en" || path.startsWith("/en/")) return "en"
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === "id" || saved === "en") return saved
  }
  return "en"
}

export const FrontendI18nProvider: ParentComponent = (props) => {
  const [locale, setLocale] = createSignal<Language>(resolveInitialLocale())

  const dict = createMemo<FrontendDictionary>(() =>
    locale() === "id" ? frontendId : frontendEn
  )

  const toggleLocale = () => {
    setLocale((current) => (current === "en" ? "id" : "en"))
  }

  createEffect(
    () => locale(),
    (current) => {
      if (typeof document !== "undefined") {
        document.documentElement.lang = current
      }
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, current)
      }
    }
  )

  return (
    <FrontendI18nContext
      value={{
        locale,
        setLocale,
        toggleLocale,
        dict,
      }}
    >
      {props.children}
    </FrontendI18nContext>
  )
}

export function useFrontendI18n(): FrontendI18nContextValue {
  return useContext(FrontendI18nContext)
}
