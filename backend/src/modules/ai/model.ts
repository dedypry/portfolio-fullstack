import { z } from "zod";

export const FIELD_TYPES = [
  "project.name",
  "project.tagline",
  "project.description",
  "blog.title",
  "blog.excerpt",
  "blog.content",
  "experience.role",
  "experience.highlight",
  "education.degree",
  "education.description",
  "profile.role",
  "profile.headlineLine",
  "profile.headlineHighlight",
  "profile.tagline",
  "profile.description",
  "freeform",
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

const langSchema = z.enum(["en", "id"]);
const fieldTypeSchema = z.enum(FIELD_TYPES);

export const aiAssistBodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("improve"),
    text: z.string().min(1).max(8000),
    lang: langSchema,
    fieldType: fieldTypeSchema,
  }),
  z.object({
    action: z.literal("translate"),
    text: z.string().min(1).max(8000),
    fromLang: langSchema,
    toLang: langSchema,
    fieldType: fieldTypeSchema,
  }),
  z.object({
    action: z.literal("generate"),
    fieldType: fieldTypeSchema,
    lang: langSchema,
    context: z
      .record(z.string(), z.union([z.string(), z.array(z.string())]).optional())
      .optional(),
  }),
]);

export type AiAssistInput = z.infer<typeof aiAssistBodySchema>;

export interface ModerationVerdict {
  approved: boolean;
  severity?: "low" | "high";
  reason?: string;
  recommendation: "APPROVE" | "REJECT" | "SPAM";
}
