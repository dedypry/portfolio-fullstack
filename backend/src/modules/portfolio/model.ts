import { z } from "zod";

function translationsOf<T extends z.ZodTypeAny>(schema: T) {
  return z.object({
    en: schema,
    id: schema,
  });
}

export const profileTxSchema = z.object({
  role: z.string().min(1),
  tagline: z.string().min(1),
  description: z.string().min(1),
  headlineLine1: z.string().min(1),
  headlineHighlight: z.string().min(1),
});

export const profileSchema = z.object({
  name: z.string().min(1, "Required"),
  initials: z.string().min(1).max(4),
  email: z.string().email(),
  phone: z.string().min(1),
  location: z.string().min(1),
  linkedin: z.string().min(1),
  github: z.string().min(1),
  avatarUrl: z.string().nullable().optional(),
  available: z.boolean(),
  translations: translationsOf(profileTxSchema),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export const experienceTxSchema = z.object({
  role: z.string().min(1),
  highlights: z.array(z.string().min(1)).min(1),
});

export const experienceSchema = z.object({
  company: z.string().min(1),
  location: z.string().min(1),
  period: z.string().min(1),
  type: z.enum(["FULL_TIME", "CONTRACT", "FREELANCE", "INTERNSHIP"]),
  stack: z.array(z.string()),
  order: z.number().int().min(0).optional(),
  translations: translationsOf(experienceTxSchema),
});

export type ExperienceInput = z.infer<typeof experienceSchema>;

export const educationTxSchema = z.object({
  degree: z.string().min(1),
  description: z.string(),
});

export const educationSchema = z.object({
  school: z.string().min(1),
  location: z.string().min(1),
  period: z.string().min(1),
  order: z.number().int().min(0).optional(),
  translations: translationsOf(educationTxSchema),
});

export type EducationInput = z.infer<typeof educationSchema>;

export const projectTxSchema = z.object({
  name: z.string().min(1),
  tagline: z.string().min(1),
  description: z.string().min(1),
  impact: z.string().optional(),
});

export const projectSchema = z.object({
  category: z.string().min(1),
  accent: z.string(),
  link: z.string(),
  stack: z.array(z.string()),
  coverImage: z.string(),
  order: z.number().int().min(0).optional(),
  featured: z.boolean(),
  translations: translationsOf(projectTxSchema),
});

export type ProjectInput = z.infer<typeof projectSchema>;

export const skillGroupTxSchema = z.object({
  title: z.string().min(1),
});

export const skillGroupSchema = z.object({
  key: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/i, "letters, digits, hyphens only"),
  order: z.number().int().min(0).optional(),
  translations: translationsOf(skillGroupTxSchema),
});

export type SkillGroupInput = z.infer<typeof skillGroupSchema>;

export const skillSchema = z.object({
  name: z.string().min(1),
  proficiency: z.number().int().min(1).max(5).nullable(),
  order: z.number().int(),
  groupId: z.string().min(1),
});

export type SkillInput = z.infer<typeof skillSchema>;

export interface ProfileView {
  name: string;
  initials: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  avatarUrl: string | null;
  available: boolean;
  role: string;
  tagline: string;
  description: string;
  headlineLine1: string;
  headlineHighlight: string;
}

export interface ExperienceView {
  id: string;
  company: string;
  location: string;
  period: string;
  type: "fulltime" | "freelance" | "projectBased";
  stack: string[];
  role: string;
  highlights: string[];
}

export interface ProjectView {
  id: string;
  category: string;
  accent: string | null;
  link: string | null;
  stack: string[];
  coverImage: string | null;
  featured: boolean;
  name: string;
  tagline: string;
  description: string;
  impact?: string;
}

export interface EducationView {
  id: string;
  school: string;
  location: string;
  period: string;
  degree: string;
  description: string;
}

export interface SkillGroupView {
  id: string;
  key: string;
  title: string;
  skills: string[];
}
