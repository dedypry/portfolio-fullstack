import { and, asc, desc, eq, gt, gte, lt, lte, ne, sql } from "drizzle-orm"
import { db } from "../../db"
import {
  educations,
  experiences,
  profiles,
  projects,
  skillGroups,
  skills,
  type EducationTx,
  type ExperienceTx,
  type ProfileTx,
  type ProjectTx,
  type SkillGroupTx,
} from "../../db/schema"
import {
  SEED_EDUCATIONS,
  SEED_EXPERIENCES,
  SEED_PROFILE,
  SEED_PROJECTS,
  SEED_SKILL_GROUPS,
} from "../../db/seedData"
import { ServiceError } from "../../utils/errors"
import { pickT, type Language } from "../../utils/translations"
import type {
  EducationInput,
  EducationView,
  ExperienceInput,
  ExperienceView,
  ProfileInput,
  ProfileView,
  ProjectInput,
  ProjectView,
  SkillGroupInput,
  SkillGroupView,
  SkillInput,
} from "./model"

const TYPE_LABEL_MAP: Record<
  string,
  "fulltime" | "freelance" | "projectBased"
> = {
  FULL_TIME: "fulltime",
  FREELANCE: "freelance",
  CONTRACT: "projectBased",
  INTERNSHIP: "fulltime",
}

type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0]
type OrderedTable =
  typeof experiences | typeof educations | typeof projects | typeof skillGroups

async function resolveAndShiftOrderForCreate(
  tx: DbTx,
  table: OrderedTable,
  requestedOrder?: number
): Promise<number> {
  const t = table as typeof skillGroups
  if (requestedOrder === undefined) {
    const [row] = await tx
      .select({ maxOrder: sql<number | null>`max(${t.order})` })
      .from(t)
    return row?.maxOrder != null ? Number(row.maxOrder) + 1 : 0
  }

  const [conflict] = await tx
    .select({ id: t.id })
    .from(t)
    .where(eq(t.order, requestedOrder))
    .limit(1)

  if (conflict) {
    await tx
      .update(t)
      .set({ order: sql`${t.order} + 1` })
      .where(gte(t.order, requestedOrder))
  }

  return requestedOrder
}

async function shiftOrderForUpdate(
  tx: DbTx,
  table: OrderedTable,
  id: string,
  oldOrder: number,
  newOrder: number
): Promise<void> {
  if (newOrder === oldOrder) return
  const t = table as typeof skillGroups

  if (newOrder < oldOrder) {
    await tx
      .update(t)
      .set({ order: sql`${t.order} + 1` })
      .where(and(ne(t.id, id), gte(t.order, newOrder), lt(t.order, oldOrder)))
  } else {
    await tx
      .update(t)
      .set({ order: sql`${t.order} - 1` })
      .where(and(ne(t.id, id), gt(t.order, oldOrder), lte(t.order, newOrder)))
  }
}

export abstract class PortfolioService {
  /* ─── Public Views ──────────────────────────────────────── */

  static async getProfile(lang: Language): Promise<ProfileView> {
    try {
      const dbProfile = await db.query.profiles.findFirst()
      if (dbProfile) {
        const tx = pickT<ProfileTx>(
          dbProfile.translations,
          lang,
          SEED_PROFILE.translations[lang]
        )
        return {
          name: dbProfile.name,
          initials: dbProfile.initials,
          email: dbProfile.email,
          phone: dbProfile.phone,
          location: dbProfile.location,
          linkedin: dbProfile.linkedin,
          github: dbProfile.github,
          avatarUrl: dbProfile.avatarUrl ?? null,
          available: dbProfile.available,
          ...tx,
        }
      }
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "[portfolio.getProfile] DB unavailable, using fallback.",
          err
        )
      }
    }

    return {
      name: SEED_PROFILE.name,
      initials: SEED_PROFILE.initials,
      email: SEED_PROFILE.email,
      phone: SEED_PROFILE.phone,
      location: SEED_PROFILE.location,
      linkedin: SEED_PROFILE.linkedin,
      github: SEED_PROFILE.github,
      avatarUrl: null,
      available: SEED_PROFILE.available,
      ...SEED_PROFILE.translations[lang],
    }
  }

  static async getExperiences(lang: Language): Promise<ExperienceView[]> {
    try {
      const items = await db
        .select()
        .from(experiences)
        .orderBy(asc(experiences.order), desc(experiences.createdAt))

      if (items.length > 0) {
        return items.map((item) => {
          const tx = pickT<ExperienceTx>(item.translations, lang, {
            role: "",
            highlights: [],
          })
          return {
            id: item.id,
            company: item.company,
            location: item.location,
            period: item.period,
            type: TYPE_LABEL_MAP[item.type] ?? "fulltime",
            stack: item.stack,
            role: tx.role,
            highlights: tx.highlights,
          }
        })
      }
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "[portfolio.getExperiences] DB unavailable, using fallback.",
          err
        )
      }
    }

    return SEED_EXPERIENCES.map((item) => {
      const tx = item.translations[lang]
      return {
        id: item.key,
        company: item.company,
        location: item.location,
        period: item.period,
        type: TYPE_LABEL_MAP[item.type] ?? "fulltime",
        stack: item.stack,
        role: tx.role,
        highlights: tx.highlights,
      }
    })
  }

  static async getProjects(lang: Language): Promise<ProjectView[]> {
    try {
      const items = await db
        .select()
        .from(projects)
        .orderBy(asc(projects.order), desc(projects.createdAt))

      if (items.length > 0) {
        return items.map((item) => {
          const tx = pickT<ProjectTx>(item.translations, lang, {
            name: "",
            tagline: "",
            description: "",
            impact: "",
          })
          return {
            id: item.id,
            category: item.category,
            accent: item.accent,
            link: item.link,
            stack: item.stack,
            coverImage: item.coverImage,
            featured: item.featured,
            ...tx,
          }
        })
      }
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "[portfolio.getProjects] DB unavailable, using fallback.",
          err
        )
      }
    }

    return SEED_PROJECTS.map((item, idx) => ({
      id: `seed-${idx}`,
      category: item.category,
      accent: item.accent,
      link: item.link,
      stack: item.stack,
      coverImage: item.coverImage,
      featured: item.featured,
      ...item.translations[lang],
    }))
  }

  static async getEducation(lang: Language): Promise<EducationView[]> {
    try {
      const items = await db
        .select()
        .from(educations)
        .orderBy(asc(educations.order), desc(educations.createdAt))

      if (items.length > 0) {
        return items.map((item) => {
          const tx = pickT<EducationTx>(item.translations, lang, {
            degree: "",
            description: "",
          })
          return {
            id: item.id,
            school: item.school,
            location: item.location,
            period: item.period,
            degree: tx.degree,
            description: tx.description ?? "",
          }
        })
      }
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "[portfolio.getEducation] DB unavailable, using fallback.",
          err
        )
      }
    }

    return SEED_EDUCATIONS.map((item, idx) => ({
      id: `seed-${idx}`,
      school: item.school,
      location: item.location,
      period: item.period,
      degree: item.translations[lang].degree,
      description: item.translations[lang].description ?? "",
    }))
  }

  static async getSkillGroups(lang: Language): Promise<SkillGroupView[]> {
    try {
      const groups = await db.query.skillGroups.findMany({
        orderBy: [asc(skillGroups.order)],
        with: {
          skills: {
            orderBy: [asc(skills.order), asc(skills.name)],
          },
        },
      })

      if (groups.length > 0) {
        return groups.map((group) => {
          const tx = pickT<SkillGroupTx>(group.translations, lang, {
            title: group.key,
          })
          return {
            id: group.id,
            key: group.key,
            title: tx.title,
            skills: group.skills.map((s) => s.name),
          }
        })
      }
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(
          "[portfolio.getSkillGroups] DB unavailable, using fallback.",
          err
        )
      }
    }

    return SEED_SKILL_GROUPS.map((g) => ({
      id: g.key,
      key: g.key,
      title: g.translations[lang].title,
      skills: g.skills,
    }))
  }

  static async getPublicPortfolio(lang: Language) {
    const [profile, expList, projectList, eduList, groupList] =
      await Promise.all([
        this.getProfile(lang),
        this.getExperiences(lang),
        this.getProjects(lang),
        this.getEducation(lang),
        this.getSkillGroups(lang),
      ])

    return {
      lang,
      profile,
      experiences: expList,
      projects: projectList,
      education: eduList,
      skillGroups: groupList,
    }
  }

  /* ─── Admin Profile ─────────────────────────────────────── */

  static async getAdminProfile() {
    const profile = await db.query.profiles.findFirst()
    return profile ?? null
  }

  static async upsertProfile(input: ProfileInput) {
    const data = {
      ...input,
      avatarUrl: input.avatarUrl?.trim() || null,
      coverUrl: input.coverUrl?.trim() || null,
    }
    const existing = await db.query.profiles.findFirst()
    if (existing) {
      const [updated] = await db
        .update(profiles)
        .set(data)
        .where(eq(profiles.id, existing.id))
        .returning()
      return updated!
    }
    const [created] = await db.insert(profiles).values(data).returning()
    return created!
  }

  /* ─── Admin Experiences ─────────────────────────────────── */

  static listExperiences() {
    return db
      .select()
      .from(experiences)
      .orderBy(asc(experiences.order), desc(experiences.createdAt))
  }

  static async getExperience(id: string) {
    const item = await db.query.experiences.findFirst({
      where: eq(experiences.id, id),
    })
    if (!item) throw new ServiceError(404, "Not found")
    return item
  }

  static async createExperience(input: ExperienceInput) {
    return db.transaction(async (tx) => {
      const order = await resolveAndShiftOrderForCreate(
        tx,
        experiences,
        input.order
      )
      const [item] = await tx
        .insert(experiences)
        .values({ ...input, order })
        .returning()
      return item!
    })
  }

  static async updateExperience(id: string, input: ExperienceInput) {
    return db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: experiences.id, order: experiences.order })
        .from(experiences)
        .where(eq(experiences.id, id))
        .limit(1)
      if (!existing) throw new ServiceError(404, "Not found")

      const nextOrder = input.order ?? existing.order
      await shiftOrderForUpdate(tx, experiences, id, existing.order, nextOrder)

      const [item] = await tx
        .update(experiences)
        .set({ ...input, order: nextOrder })
        .where(eq(experiences.id, id))
        .returning()
      return item!
    })
  }

  static async deleteExperience(id: string) {
    const [deleted] = await db
      .delete(experiences)
      .where(eq(experiences.id, id))
      .returning({ id: experiences.id })
    if (!deleted) throw new ServiceError(404, "Not found")
  }

  /* ─── Admin Education ───────────────────────────────────── */

  static listEducation() {
    return db
      .select()
      .from(educations)
      .orderBy(asc(educations.order), desc(educations.createdAt))
  }

  static async getEducationById(id: string) {
    const item = await db.query.educations.findFirst({
      where: eq(educations.id, id),
    })
    if (!item) throw new ServiceError(404, "Not found")
    return item
  }

  static async createEducation(input: EducationInput) {
    return db.transaction(async (tx) => {
      const order = await resolveAndShiftOrderForCreate(
        tx,
        educations,
        input.order
      )
      const [item] = await tx
        .insert(educations)
        .values({ ...input, order })
        .returning()
      return item!
    })
  }

  static async updateEducation(id: string, input: EducationInput) {
    return db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: educations.id, order: educations.order })
        .from(educations)
        .where(eq(educations.id, id))
        .limit(1)
      if (!existing) throw new ServiceError(404, "Not found")

      const nextOrder = input.order ?? existing.order
      await shiftOrderForUpdate(tx, educations, id, existing.order, nextOrder)

      const [item] = await tx
        .update(educations)
        .set({ ...input, order: nextOrder })
        .where(eq(educations.id, id))
        .returning()
      return item!
    })
  }

  static async deleteEducation(id: string) {
    const [deleted] = await db
      .delete(educations)
      .where(eq(educations.id, id))
      .returning({ id: educations.id })
    if (!deleted) throw new ServiceError(404, "Not found")
  }

  /* ─── Admin Projects ────────────────────────────────────── */

  static listProjects() {
    return db
      .select()
      .from(projects)
      .orderBy(asc(projects.order), desc(projects.createdAt))
  }

  static async getProject(id: string) {
    const item = await db.query.projects.findFirst({
      where: eq(projects.id, id),
    })
    if (!item) throw new ServiceError(404, "Not found")
    return item
  }

  static async createProject(input: ProjectInput) {
    return db.transaction(async (tx) => {
      const order = await resolveAndShiftOrderForCreate(
        tx,
        projects,
        input.order
      )
      const data = {
        ...input,
        order,
        accent: input.accent || null,
        link: input.link || null,
        coverImage: input.coverImage || null,
      }
      const [item] = await tx.insert(projects).values(data).returning()
      return item!
    })
  }

  static async updateProject(id: string, input: ProjectInput) {
    return db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: projects.id, order: projects.order })
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1)
      if (!existing) throw new ServiceError(404, "Not found")

      const nextOrder = input.order ?? existing.order
      await shiftOrderForUpdate(tx, projects, id, existing.order, nextOrder)

      const data = {
        ...input,
        order: nextOrder,
        accent: input.accent || null,
        link: input.link || null,
        coverImage: input.coverImage || null,
      }
      const [item] = await tx
        .update(projects)
        .set(data)
        .where(eq(projects.id, id))
        .returning()
      return item!
    })
  }

  static async deleteProject(id: string) {
    const [deleted] = await db
      .delete(projects)
      .where(eq(projects.id, id))
      .returning({ id: projects.id })
    if (!deleted) throw new ServiceError(404, "Not found")
  }

  /* ─── Admin Skill Groups & Skills ───────────────────────── */

  static listSkillGroups() {
    return db.query.skillGroups.findMany({
      orderBy: [asc(skillGroups.order)],
      with: {
        skills: {
          orderBy: [asc(skills.order), asc(skills.name)],
        },
      },
    })
  }

  static async getSkillGroup(id: string) {
    const group = await db.query.skillGroups.findFirst({
      where: eq(skillGroups.id, id),
      with: {
        skills: {
          orderBy: [asc(skills.order), asc(skills.name)],
        },
      },
    })
    if (!group) throw new ServiceError(404, "Not found")
    return group
  }

  static async createSkillGroup(input: SkillGroupInput) {
    const existing = await db.query.skillGroups.findFirst({
      where: eq(skillGroups.key, input.key),
    })
    if (existing) {
      throw new ServiceError(409, `Group key "${input.key}" already exists.`)
    }
    return db.transaction(async (tx) => {
      const order = await resolveAndShiftOrderForCreate(
        tx,
        skillGroups,
        input.order
      )
      const [group] = await tx
        .insert(skillGroups)
        .values({ ...input, order })
        .returning()
      return group!
    })
  }

  static async updateSkillGroup(id: string, input: SkillGroupInput) {
    const conflict = await db.query.skillGroups.findFirst({
      where: and(eq(skillGroups.key, input.key), ne(skillGroups.id, id)),
    })
    if (conflict) {
      throw new ServiceError(409, `Group key "${input.key}" already exists.`)
    }
    return db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: skillGroups.id, order: skillGroups.order })
        .from(skillGroups)
        .where(eq(skillGroups.id, id))
        .limit(1)
      if (!existing) throw new ServiceError(404, "Not found")

      const nextOrder = input.order ?? existing.order
      await shiftOrderForUpdate(tx, skillGroups, id, existing.order, nextOrder)

      const [group] = await tx
        .update(skillGroups)
        .set({ ...input, order: nextOrder })
        .where(eq(skillGroups.id, id))
        .returning()
      return group!
    })
  }

  static async deleteSkillGroup(id: string) {
    const [deleted] = await db
      .delete(skillGroups)
      .where(eq(skillGroups.id, id))
      .returning({ id: skillGroups.id })
    if (!deleted) throw new ServiceError(404, "Not found")
  }

  static async createSkill(input: SkillInput) {
    const [skill] = await db.insert(skills).values(input).returning()
    return skill!
  }

  static async updateSkill(id: string, input: SkillInput) {
    const [skill] = await db
      .update(skills)
      .set(input)
      .where(eq(skills.id, id))
      .returning()
    if (!skill) throw new ServiceError(404, "Not found")
    return skill
  }

  static async deleteSkill(id: string) {
    const [deleted] = await db
      .delete(skills)
      .where(eq(skills.id, id))
      .returning({ id: skills.id })
    if (!deleted) throw new ServiceError(404, "Not found")
  }
}
