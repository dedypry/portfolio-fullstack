import * as i18n from "@solid-primitives/i18n"
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  useContext,
  type Accessor,
  type ParentComponent,
} from "solid-js"
import { enDict } from "./locales/en.ts"
import { idDict, type Dictionary } from "./locales/id.ts"

export const SUPPORTED_LOCALES = ["id", "en"] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]
export type FlatDictionary = i18n.Flatten<Dictionary>
export type AppTranslator = i18n.Translator<FlatDictionary>

const DEFAULT_STORAGE_KEY = "client-apps:locale"

const dictionaries: Record<Locale, FlatDictionary> = {
  id: i18n.flatten(idDict),
  en: i18n.flatten(enDict),
}

export interface I18nContextValue {
  locale: Accessor<Locale>
  setLocale: (next: Locale) => void
  toggleLocale: () => void
  t: AppTranslator
  locales: readonly Locale[]
}

export const I18nContext = createContext<I18nContextValue>()

function isSupportedLocale(value: string | null | undefined): value is Locale {
  return value === "id" || value === "en"
}

function resolveInitialLocale(
  preferred: Locale | undefined,
  storageKey: string
): Locale {
  if (preferred) {
    return preferred
  }
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(storageKey)
    if (isSupportedLocale(saved)) {
      return saved
    }
  }
  return "id"
}

export interface I18nProviderProps {
  initialLocale?: Locale
  storageKey?: string
}

/** Provides reactive multi-language state and translator powered by @solid-primitives/i18n. */
export const I18nProvider: ParentComponent<I18nProviderProps> = (props) => {
  const storageKey = props.storageKey ?? DEFAULT_STORAGE_KEY
  const [locale, setLocaleSignal] = createSignal<Locale>(
    resolveInitialLocale(props.initialLocale, storageKey)
  )

  const dict = createMemo(() => dictionaries[locale()])
  const t = i18n.translator(dict, i18n.resolveTemplate)

  const setLocale = (next: Locale) => {
    setLocaleSignal(next)
  }

  const toggleLocale = () => {
    setLocaleSignal((current) => (current === "id" ? "en" : "id"))
  }

  createEffect(
    () => locale(),
    (currentLocale) => {
      if (typeof document !== "undefined") {
        document.documentElement.lang = currentLocale
      }
      if (typeof window !== "undefined") {
        window.localStorage.setItem(storageKey, currentLocale)
      }
    }
  )

  return (
    <I18nContext
      value={{
        locale,
        setLocale,
        toggleLocale,
        t,
        locales: SUPPORTED_LOCALES,
      }}
    >
      {props.children}
    </I18nContext>
  )
}

/** Access the active I18n context inside an I18nProvider. */
export function useI18n(): I18nContextValue {
  return useContext(I18nContext)
}

/** Helper to build a standalone reactive translator for custom app dictionaries. */
export function createAppI18n<
  TLocale extends string,
  TDict extends i18n.BaseRecordDict,
>(localeMap: Record<TLocale, TDict>, initialLocale: TLocale) {
  const flatMap = Object.fromEntries(
    Object.entries(localeMap).map(([key, value]) => [
      key,
      i18n.flatten(value as TDict),
    ])
  ) as Record<TLocale, i18n.Flatten<TDict>>

  const [localeSignal, setLocaleSignal] = createSignal<string>(initialLocale)
  const locale: Accessor<TLocale> = () => localeSignal() as TLocale
  const setLocale = (next: TLocale) => {
    setLocaleSignal(next as string)
  }
  const dict = createMemo(() => flatMap[locale()])
  const t = i18n.translator(dict, i18n.resolveTemplate)

  return {
    locale,
    setLocale,
    t,
  }
}

export * as solidI18n from "@solid-primitives/i18n"
export { enDict, idDict, type Dictionary }
