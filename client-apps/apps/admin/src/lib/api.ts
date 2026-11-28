import {
  httpClient,
  type AdminBlog,
  type AdminComment,
  type AdminDashboardStats,
  type AdminEducation,
  type AdminExperience,
  type AdminMessage,
  type AdminNotifications,
  type AdminProfile,
  type AdminProject,
  type AdminSkill,
  type AdminSkillGroup,
  type AdminUser,
  type AiFieldType,
  type BlogStatus,
  type BlogTx,
  type CommentStatus,
  type EducationTx,
  type ExperienceTx,
  type ExperienceTypeDb,
  type Language,
  type MessageStatus,
  type ProfileTx,
  type ProjectTx,
  type SkillGroupTx,
  type Translations,
} from "@repo/libs"

export function getErrorMessage(err: unknown, fallback = "Request failed"): string {
  const apiErr = (err as { response?: { data?: { error?: string } } })?.response
    ?.data?.error
  if (apiErr) return apiErr
  if (err instanceof Error && err.message) return err.message
  return fallback
}

/* ─── Auth ────────────────────────────────────────────────── */

export async function loginAdmin(
  email: string,
  password: string
): Promise<AdminUser> {
  const res = await httpClient.post<{ user: AdminUser }>("/auth/login", {
    email,
    password,
  })
  return res.data.user
}

export async function logoutAdmin(): Promise<void> {
  await httpClient.post("/auth/logout")
}

export async function fetchCurrentAdmin(): Promise<AdminUser> {
  const res = await httpClient.get<{ user: AdminUser }>("/auth/me")
  return res.data.user
}

/* ─── Dashboard & Notifications ───────────────────────────── */

export async function fetchDashboard(): Promise<{
  stats: AdminDashboardStats
  notifications: AdminNotifications
}> {
  const res = await httpClient.get<{
    stats: AdminDashboardStats
    notifications: AdminNotifications
  }>("/admin/dashboard")
  return res.data
}

export async function fetchNotifications(): Promise<AdminNotifications> {
  const res = await httpClient.get<AdminNotifications>("/admin/notifications")
  return res.data
}

/* ─── Profile ─────────────────────────────────────────────── */

export async function fetchAdminProfile(): Promise<AdminProfile | null> {
  const res = await httpClient.get<{ profile: AdminProfile | null }>(
    "/admin/profile"
  )
  return res.data.profile
}

export async function saveAdminProfile(payload: {
  name: string
  initials: string
  email: string
  phone: string
  location: string
  linkedin: string
  github: string
  avatarUrl: string
  available: boolean
  translations: Translations<ProfileTx>
}): Promise<AdminProfile> {
  const res = await httpClient.put<{ profile: AdminProfile }>(
    "/admin/profile",
    payload
  )
  return res.data.profile
}

/* ─── Experiences ─────────────────────────────────────────── */

export async function fetchAdminExperiences(): Promise<AdminExperience[]> {
  const res = await httpClient.get<{ items: AdminExperience[] }>(
    "/admin/experiences"
  )
  return res.data.items
}

export async function fetchAdminExperience(id: string): Promise<AdminExperience> {
  const res = await httpClient.get<{ item: AdminExperience }>(
    `/admin/experiences/${id}`
  )
  return res.data.item
}

export interface ExperiencePayload {
  company: string
  location: string
  period: string
  type: ExperienceTypeDb
  stack: string[]
  order: number
  translations: Translations<ExperienceTx>
}

export async function createAdminExperience(
  payload: ExperiencePayload
): Promise<AdminExperience> {
  const res = await httpClient.post<{ item: AdminExperience }>(
    "/admin/experiences",
    payload
  )
  return res.data.item
}

export async function updateAdminExperience(
  id: string,
  payload: ExperiencePayload
): Promise<AdminExperience> {
  const res = await httpClient.put<{ item: AdminExperience }>(
    `/admin/experiences/${id}`,
    payload
  )
  return res.data.item
}

export async function deleteAdminExperience(id: string): Promise<void> {
  await httpClient.delete(`/admin/experiences/${id}`)
}

/* ─── Education ───────────────────────────────────────────── */

export async function fetchAdminEducationList(): Promise<AdminEducation[]> {
  const res = await httpClient.get<{ items: AdminEducation[] }>(
    "/admin/education"
  )
  return res.data.items
}

export async function fetchAdminEducation(id: string): Promise<AdminEducation> {
  const res = await httpClient.get<{ item: AdminEducation }>(
    `/admin/education/${id}`
  )
  return res.data.item
}

export interface EducationPayload {
  school: string
  location: string
  period: string
  order: number
  translations: Translations<EducationTx>
}

export async function createAdminEducation(
  payload: EducationPayload
): Promise<AdminEducation> {
  const res = await httpClient.post<{ item: AdminEducation }>(
    "/admin/education",
    payload
  )
  return res.data.item
}

export async function updateAdminEducation(
  id: string,
  payload: EducationPayload
): Promise<AdminEducation> {
  const res = await httpClient.put<{ item: AdminEducation }>(
    `/admin/education/${id}`,
    payload
  )
  return res.data.item
}

export async function deleteAdminEducation(id: string): Promise<void> {
  await httpClient.delete(`/admin/education/${id}`)
}

/* ─── Projects ────────────────────────────────────────────── */

export async function fetchAdminProjects(): Promise<AdminProject[]> {
  const res = await httpClient.get<{ items: AdminProject[] }>("/admin/projects")
  return res.data.items
}

export async function fetchAdminProject(id: string): Promise<AdminProject> {
  const res = await httpClient.get<{ item: AdminProject }>(
    `/admin/projects/${id}`
  )
  return res.data.item
}

export interface ProjectPayload {
  category: string
  accent: string
  link: string
  stack: string[]
  coverImage: string
  order: number
  featured: boolean
  translations: Translations<ProjectTx>
}

export async function createAdminProject(
  payload: ProjectPayload
): Promise<AdminProject> {
  const res = await httpClient.post<{ item: AdminProject }>(
    "/admin/projects",
    payload
  )
  return res.data.item
}

export async function updateAdminProject(
  id: string,
  payload: ProjectPayload
): Promise<AdminProject> {
  const res = await httpClient.put<{ item: AdminProject }>(
    `/admin/projects/${id}`,
    payload
  )
  return res.data.item
}

export async function deleteAdminProject(id: string): Promise<void> {
  await httpClient.delete(`/admin/projects/${id}`)
}

/* ─── Skills ──────────────────────────────────────────────── */

export async function fetchAdminSkillGroups(): Promise<AdminSkillGroup[]> {
  const res = await httpClient.get<{ groups: AdminSkillGroup[] }>(
    "/admin/skills"
  )
  return res.data.groups
}

export interface SkillGroupPayload {
  key: string
  order: number
  translations: Translations<SkillGroupTx>
}

export async function createSkillGroup(
  payload: SkillGroupPayload
): Promise<AdminSkillGroup> {
  const res = await httpClient.post<{ group: AdminSkillGroup }>(
    "/admin/skill-groups",
    payload
  )
  return res.data.group
}

export async function updateSkillGroup(
  id: string,
  payload: SkillGroupPayload
): Promise<AdminSkillGroup> {
  const res = await httpClient.put<{ group: AdminSkillGroup }>(
    `/admin/skill-groups/${id}`,
    payload
  )
  return res.data.group
}

export async function deleteSkillGroup(id: string): Promise<void> {
  await httpClient.delete(`/admin/skill-groups/${id}`)
}

export interface SkillPayload {
  name: string
  proficiency: number | null
  order: number
  groupId: string
}

export async function createSkill(payload: SkillPayload): Promise<AdminSkill> {
  const res = await httpClient.post<{ skill: AdminSkill }>(
    "/admin/skills",
    payload
  )
  return res.data.skill
}

export async function updateSkill(
  id: string,
  payload: SkillPayload
): Promise<AdminSkill> {
  const res = await httpClient.put<{ skill: AdminSkill }>(
    `/admin/skills/${id}`,
    payload
  )
  return res.data.skill
}

export async function deleteSkill(id: string): Promise<void> {
  await httpClient.delete(`/admin/skills/${id}`)
}

/* ─── Blogs ───────────────────────────────────────────────── */

export async function fetchAdminBlogs(): Promise<AdminBlog[]> {
  const res = await httpClient.get<{ items: AdminBlog[] }>("/admin/blogs")
  return res.data.items
}

export async function fetchAdminBlog(id: string): Promise<AdminBlog> {
  const res = await httpClient.get<{ item: AdminBlog }>(`/admin/blogs/${id}`)
  return res.data.item
}

export interface BlogPayload {
  slug: string
  status: BlogStatus
  publishedAt: string | null
  coverImage: string
  tags: string[]
  translations: Translations<BlogTx>
}

export async function createAdminBlog(payload: BlogPayload): Promise<AdminBlog> {
  const res = await httpClient.post<{ item: AdminBlog }>(
    "/admin/blogs",
    payload
  )
  return res.data.item
}

export async function updateAdminBlog(
  id: string,
  payload: BlogPayload
): Promise<AdminBlog> {
  const res = await httpClient.put<{ item: AdminBlog }>(
    `/admin/blogs/${id}`,
    payload
  )
  return res.data.item
}

export async function deleteAdminBlog(id: string): Promise<void> {
  await httpClient.delete(`/admin/blogs/${id}`)
}

/* ─── Comments & Messages ─────────────────────────────────── */

export async function fetchAdminComments(
  status?: CommentStatus | "ALL"
): Promise<AdminComment[]> {
  const res = await httpClient.get<{ items: AdminComment[] }>(
    "/admin/comments",
    {
      params: status && status !== "ALL" ? { status } : undefined,
    }
  )
  return res.data.items
}

export async function updateAdminCommentStatus(
  id: string,
  status: CommentStatus
): Promise<void> {
  await httpClient.patch(`/admin/comments/${id}`, { status })
}

export async function deleteAdminComment(id: string): Promise<void> {
  await httpClient.delete(`/admin/comments/${id}`)
}

export async function fetchAdminMessages(
  status?: MessageStatus | "ALL"
): Promise<AdminMessage[]> {
  const res = await httpClient.get<{ items: AdminMessage[] }>(
    "/admin/messages",
    {
      params: status && status !== "ALL" ? { status } : undefined,
    }
  )
  return res.data.items
}

export async function updateAdminMessageStatus(
  id: string,
  status: MessageStatus
): Promise<void> {
  await httpClient.patch(`/admin/messages/${id}`, { status })
}

export async function markAllMessagesRead(): Promise<void> {
  await httpClient.post("/admin/messages/mark-all-read")
}

export async function deleteAdminMessage(id: string): Promise<void> {
  await httpClient.delete(`/admin/messages/${id}`)
}

/* ─── Upload & AI Assist ──────────────────────────────────── */

export async function uploadAdminImage(
  file: File,
  folder?: string
): Promise<{ url: string }> {
  const form = new FormData()
  form.append("file", file)
  if (folder?.trim()) {
    form.append("folder", folder.trim())
  }
  const res = await httpClient.post<{ url: string }>("/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return res.data
}

export async function requestAiAssist(
  payload:
    | {
        action: "improve"
        text: string
        lang: Language
        fieldType: AiFieldType
      }
    | {
        action: "translate"
        text: string
        fromLang: Language
        toLang: Language
        fieldType: AiFieldType
      }
    | {
        action: "generate"
        fieldType: AiFieldType
        lang: Language
        context?: Record<string, string | string[] | undefined>
      }
): Promise<string> {
  const res = await httpClient.post<{ result: string }>("/admin/ai", payload)
  return res.data.result
}
