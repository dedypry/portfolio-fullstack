export type Language = "en" | "id"
export type Translations<T> = Record<Language, T>

export type UserRole = "ADMIN" | "EDITOR"
export type ExperienceTypeDb =
  "FULL_TIME" | "CONTRACT" | "FREELANCE" | "INTERNSHIP"
export type BlogStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED"
export type CommentStatus = "PENDING" | "APPROVED" | "REJECTED" | "SPAM"
export type MessageStatus = "UNREAD" | "READ" | "ARCHIVED"

export interface ProfileTx {
  role: string
  tagline: string
  description: string
  headlineLine1: string
  headlineHighlight: string
}

export interface ExperienceTx {
  role: string
  highlights: string[]
}

export interface EducationTx {
  degree: string
  description?: string
}

export interface ProjectTx {
  name: string
  tagline: string
  description: string
  impact?: string
}

export interface SkillGroupTx {
  title: string
}

export interface BlogTx {
  title: string
  excerpt: string
  content: string
}

export interface ProfileView {
  name: string
  initials: string
  email: string
  phone: string
  location: string
  linkedin: string
  github: string
  avatarUrl: string | null
  available: boolean
  role: string
  tagline: string
  description: string
  headlineLine1: string
  headlineHighlight: string
}

export interface ExperienceView {
  id: string
  company: string
  location: string
  period: string
  type: "fulltime" | "freelance" | "projectBased"
  stack: string[]
  role: string
  highlights: string[]
}

export interface ProjectView {
  id: string
  category: string
  accent: string | null
  link: string | null
  stack: string[]
  coverImage: string | null
  featured: boolean
  name: string
  tagline: string
  description: string
  impact?: string
}

export interface EducationView {
  id: string
  school: string
  location: string
  period: string
  degree: string
  description: string
}

export interface SkillGroupView {
  id: string
  key: string
  title: string
  skills: string[]
}

export interface PortfolioResponse {
  lang: Language
  profile: ProfileView
  experiences: ExperienceView[]
  projects: ProjectView[]
  education: EducationView[]
  skillGroups: SkillGroupView[]
}

export interface PublicBlogCategory {
  id: string
  slug: string
  name: string
  parentId: string | null
}

export interface BlogListPageResponse {
  lang: Language
  page: number
  pageSize: number
  total: number
  totalPages: number
  posts: BlogListItem[]
}

export interface BlogListItem {
  id: string
  slug: string
  categoryId?: string | null
  categorySlug?: string | null
  categoryName?: string | null
  publishedAt: string | null
  readingTime: number | null
  coverImage: string | null
  tags: string[]
  title: string
  excerpt: string
  viewCount: number
  favoriteCount: number
  shareCount: number
  commentCount: number
}

export interface BlogDetail extends BlogListItem {
  content: string
  authorName: string | null
}

export interface CommentNode {
  id: string
  parentId: string | null
  authorName: string
  authorWebsite: string | null
  body: string
  createdAt: string
  isAiReply: boolean
  replies: CommentNode[]
}

export interface AdminUser {
  id: string
  email: string
  name: string | null
  role: UserRole
  avatarUrl: string | null
}

export interface AdminNotificationItem {
  id: string
  kind: "comment_pending" | "comment_new" | "message_unread"
  title: string
  preview: string
  href: string
  createdAt: string
}

export interface AdminNotifications {
  actionable: AdminNotificationItem[]
  recent: AdminNotificationItem[]
  counts: {
    pendingComments: number
    unreadMessages: number
    actionableTotal: number
    recentApprovedComments: number
  }
}

export interface AdminDashboardStats {
  blogs: number
  publishedBlogs: number
  experiences: number
  education: number
  projects: number
  skills: number
  pendingComments: number
  approvedComments: number
  unreadMessages: number
  totalMessages: number
}

export interface AdminProfile {
  id: string
  name: string
  initials: string
  email: string
  phone: string
  location: string
  linkedin: string
  github: string
  avatarUrl: string | null
  coverUrl: string | null
  available: boolean
  translations: Translations<ProfileTx>
}

export interface AdminExperience {
  id: string
  company: string
  location: string
  period: string
  type: ExperienceTypeDb
  stack: string[]
  order: number
  translations: Translations<ExperienceTx>
  createdAt: string
  updatedAt: string
}

export interface AdminEducation {
  id: string
  school: string
  location: string
  period: string
  order: number
  translations: Translations<EducationTx>
  createdAt: string
  updatedAt: string
}

export interface AdminProject {
  id: string
  category: string
  accent: string | null
  link: string | null
  stack: string[]
  coverImage: string | null
  order: number
  featured: boolean
  translations: Translations<ProjectTx>
  createdAt: string
  updatedAt: string
}

export interface AdminSkill {
  id: string
  name: string
  proficiency: number | null
  order: number
  groupId: string
}

export interface AdminSkillGroup {
  id: string
  key: string
  order: number
  translations: Translations<SkillGroupTx>
  skills: AdminSkill[]
}

export interface AdminBlogCategory {
  id: string
  name: string
  slug: string
  parentId: string | null
  order: number
  createdAt: string
  updatedAt: string
}

export interface AdminBlog {
  id: string
  slug: string
  categoryId?: string | null
  categoryName?: string | null
  status: BlogStatus
  publishedAt: string | null
  coverImage: string | null
  readingTime: number | null
  tags: string[]
  viewCount: number
  favoriteCount: number
  shareCount: number
  commentCount?: number
  authorId: string
  translations: Translations<BlogTx>
  createdAt: string
  updatedAt: string
}

export interface AdminComment {
  id: string
  blogId: string
  blogSlug: string
  blogTitle: string
  parentId: string | null
  authorName: string
  authorEmail: string
  authorWebsite: string | null
  body: string
  status: CommentStatus
  isAiReply: boolean
  aiModel: string | null
  createdAt: string
}

export interface AdminMessage {
  id: string
  name: string
  email: string
  subject: string | null
  body: string
  status: MessageStatus
  createdAt: string
  updatedAt: string
  readAt: string | null
}

export type NewsletterSubscriberStatus = "ACTIVE" | "UNSUBSCRIBED"

export interface AdminNewsletterSubscriber {
  id: string
  email: string
  status: NewsletterSubscriberStatus
  locale: string | null
  subscribedAt: string
  unsubscribedAt: string | null
  createdAt: string
}

export type AiFieldType =
  | "project.name"
  | "project.tagline"
  | "project.description"
  | "blog.title"
  | "blog.excerpt"
  | "blog.content"
  | "experience.role"
  | "experience.highlight"
  | "education.degree"
  | "education.description"
  | "profile.role"
  | "profile.headlineLine"
  | "profile.headlineHighlight"
  | "profile.tagline"
  | "profile.description"
  | "freeform"
