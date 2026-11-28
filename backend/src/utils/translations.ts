import type { Language, Translations } from "../db/schema";

export type {
  BlogTx,
  EducationTx,
  ExperienceTx,
  Language,
  ProfileTx,
  ProjectTx,
  SkillGroupTx,
  Translations,
} from "../db/schema";

export const SUPPORTED_LANGUAGES: readonly Language[] = ["en", "id"];

export function isLanguage(value: unknown): value is Language {
  return value === "en" || value === "id";
}

export function resolveLanguage(value: unknown): Language {
  return value === "id" ? "id" : "en";
}

export function pickT<T>(
  translations: unknown,
  lang: Language,
  fallback: T
): T {
  if (!translations || typeof translations !== "object") return fallback;
  const tx = translations as Partial<Translations<T>>;
  return tx[lang] ?? tx.en ?? fallback;
}
