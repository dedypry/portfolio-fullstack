import {
  httpClient,
  type AdminBlog,
  type AdminBlogCategory,
  type AdminComment,
  type AdminDashboardStats,
  type AdminEducation,
  type AdminExperience,
  type AdminMessage,
  type AdminNewsletterSubscriber,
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
  type NewsletterSubscriberStatus,
  type ProfileTx,
  type ProjectTx,
  type SkillGroupTx,
  type Translations,
} from "@repo/libs"
import { finalizeAiAssistOutput } from "./aiOutput.ts"

export function getErrorMessage(
  err: unknown,
  fallback = "Request failed"
): string {
  const apiErr = (err as { response?: { data?: { error?: string } } })?.response
    ?.data?.error
  if (apiErr) return apiErr
  if (err instanceof Error && err.message) return err.message
  return fallback
}

/* ─── Auth ────────────────────────────────────────────────── */

export type AdminLoginStart = {
  requires2fa: true
  challengeId: string
}

export async function startAdminLogin(
  email: string,
  password: string
): Promise<AdminLoginStart> {
  const res = await httpClient.post<AdminLoginStart>("/auth/login", {
    email,
    password,
  })
  return res.data
}

export async function verifyAdminLogin(
  challengeId: string,
  code: string
): Promise<AdminUser> {
  const res = await httpClient.post<{ user: AdminUser }>("/auth/login/2fa", {
    challengeId,
    code,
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

export async function changeAdminPassword(payload: {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}): Promise<void> {
  await httpClient.post("/auth/change-password", payload)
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
  coverUrl: string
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

export async function fetchAdminExperience(
  id: string
): Promise<AdminExperience> {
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

export interface AdminBlogListResponse {
  items: AdminBlog[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export async function fetchAdminBlogs(params?: {
  page?: number
  pageSize?: number
}): Promise<AdminBlogListResponse> {
  const res = await httpClient.get<AdminBlogListResponse>("/admin/blogs", {
    params: {
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 10,
    },
  })
  return res.data
}

export async function patchAdminBlogStatus(
  id: string,
  status: BlogStatus
): Promise<AdminBlog> {
  const res = await httpClient.patch<{ item: AdminBlog }>(
    `/admin/blogs/${id}/status`,
    { status }
  )
  return res.data.item
}

export async function fetchAdminBlog(id: string): Promise<AdminBlog> {
  const res = await httpClient.get<{ item: AdminBlog }>(`/admin/blogs/${id}`)
  return res.data.item
}

export interface BlogPayload {
  slug: string
  categoryId?: string | null
  status: BlogStatus
  publishedAt: string | null
  coverImage: string
  tags: string[]
  translations: Translations<BlogTx>
}

export interface BlogCategoryPayload {
  name: string
  slug?: string
  parentId?: string | null
  order?: number
}

export async function fetchAdminBlogCategories(): Promise<AdminBlogCategory[]> {
  const res = await httpClient.get<{ items: AdminBlogCategory[] }>(
    "/admin/blog-categories"
  )
  return res.data.items
}

export async function createAdminBlogCategory(
  payload: BlogCategoryPayload
): Promise<AdminBlogCategory> {
  const res = await httpClient.post<{ item: AdminBlogCategory }>(
    "/admin/blog-categories",
    payload
  )
  return res.data.item
}

export async function updateAdminBlogCategory(
  id: string,
  payload: BlogCategoryPayload
): Promise<AdminBlogCategory> {
  const res = await httpClient.put<{ item: AdminBlogCategory }>(
    `/admin/blog-categories/${id}`,
    payload
  )
  return res.data.item
}

export async function deleteAdminBlogCategory(id: string): Promise<void> {
  await httpClient.delete(`/admin/blog-categories/${id}`)
}

export async function createAdminBlog(
  payload: BlogPayload
): Promise<AdminBlog> {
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

export async function fetchAdminNewsletterSubscribers(
  status?: NewsletterSubscriberStatus | "ALL"
): Promise<AdminNewsletterSubscriber[]> {
  const res = await httpClient.get<{ items: AdminNewsletterSubscriber[] }>(
    "/admin/newsletter-subscribers",
    {
      params: status && status !== "ALL" ? { status } : undefined,
    }
  )
  return res.data.items
}

export async function deleteAdminNewsletterSubscriber(
  id: string
): Promise<void> {
  await httpClient.delete(`/admin/newsletter-subscribers/${id}`)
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

export type AiAssistPayload =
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

function getAdminApiBase(): string {
  const base = httpClient.defaults.baseURL ?? "http://localhost:6756"
  return base.replace(/\/$/, "")
}

function rafProgress(
  onProgress?: (accumulated: string) => void
): ((accumulated: string) => void) | undefined {
  if (!onProgress) return undefined
  let pending = ""
  let rafId: number | null = null
  const flush = () => {
    rafId = null
    onProgress(pending)
  }
  return (accumulated: string) => {
    pending = accumulated
    if (rafId === null) {
      rafId = requestAnimationFrame(flush)
    }
  }
}

export async function requestAiAssist(
  payload: AiAssistPayload,
  opts?: { onProgress?: (accumulated: string) => void }
): Promise<string> {
  const response = await fetch(`${getAdminApiBase()}/admin/ai/stream`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const errBody = (await response.json().catch(() => null)) as {
      error?: string
    } | null
    throw new Error(errBody?.error ?? `AI request failed (${response.status})`)
  }

  if (!response.body) {
    throw new Error("AI stream missing response body")
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let accumulated = ""
  const emitProgress = rafProgress(opts?.onProgress)

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    const chunk = decoder.decode(value, { stream: true })
    accumulated += chunk

    const errIdx = accumulated.indexOf("__ERROR__:")
    if (errIdx !== -1) {
      const errMsg = accumulated.slice(errIdx + "__ERROR__:".length).trim()
      throw new Error(errMsg || "AI assist failed")
    }

    emitProgress?.(accumulated)
  }

  const result = finalizeAiAssistOutput(accumulated, payload.fieldType)
  if (!result.trim()) {
    throw new Error("AI returned an empty response. Try again.")
  }
  opts?.onProgress?.(result)
  return result
}
