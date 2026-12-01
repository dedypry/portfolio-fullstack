import { relations } from "drizzle-orm"
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  type AnyPgColumn,
} from "drizzle-orm/pg-core"

export type Language = "en" | "id"
export type Translations<T> = Record<Language, T>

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

export const userRoleEnum = pgEnum("user_role", ["ADMIN", "EDITOR"])
export const experienceTypeEnum = pgEnum("experience_type", [
  "FULL_TIME",
  "CONTRACT",
  "FREELANCE",
  "INTERNSHIP",
])
export const blogStatusEnum = pgEnum("blog_status", [
  "DRAFT",
  "PUBLISHED",
  "ARCHIVED",
])
export const commentStatusEnum = pgEnum("comment_status", [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "SPAM",
])
export const messageStatusEnum = pgEnum("message_status", [
  "UNREAD",
  "READ",
  "ARCHIVED",
])
export const newsletterStatusEnum = pgEnum("newsletter_status", [
  "ACTIVE",
  "UNSUBSCRIBED",
])

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").default("ADMIN").notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
})

export const profiles = pgTable("profiles", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  initials: text("initials").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  location: text("location").notNull(),
  linkedin: text("linkedin").notNull(),
  github: text("github").notNull(),
  avatarUrl: text("avatar_url"),
  coverUrl: text("cover_url"),
  available: boolean("available").default(true).notNull(),
  translations: jsonb("translations")
    .$type<Translations<ProfileTx>>()
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
})

export const experiences = pgTable(
  "experiences",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    company: text("company").notNull(),
    location: text("location").notNull(),
    period: text("period").notNull(),
    type: experienceTypeEnum("type").notNull(),
    stack: text("stack").array().default([]).notNull(),
    order: integer("order").default(0).notNull(),
    translations: jsonb("translations")
      .$type<Translations<ExperienceTx>>()
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("experiences_order_idx").on(table.order)]
)

export const educations = pgTable(
  "educations",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    school: text("school").notNull(),
    location: text("location").notNull(),
    period: text("period").notNull(),
    order: integer("order").default(0).notNull(),
    translations: jsonb("translations")
      .$type<Translations<EducationTx>>()
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("educations_order_idx").on(table.order)]
)

export const projects = pgTable(
  "projects",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    category: text("category").notNull(),
    accent: text("accent"),
    link: text("link"),
    stack: text("stack").array().default([]).notNull(),
    coverImage: text("cover_image"),
    order: integer("order").default(0).notNull(),
    featured: boolean("featured").default(false).notNull(),
    translations: jsonb("translations")
      .$type<Translations<ProjectTx>>()
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("projects_order_idx").on(table.order),
    index("projects_featured_idx").on(table.featured),
  ]
)

export const skillGroups = pgTable(
  "skill_groups",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    key: text("key").notNull().unique(),
    order: integer("order").default(0).notNull(),
    translations: jsonb("translations")
      .$type<Translations<SkillGroupTx>>()
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("skill_groups_order_idx").on(table.order)]
)

export const skills = pgTable(
  "skills",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    proficiency: integer("proficiency"),
    order: integer("order").default(0).notNull(),
    groupId: text("group_id")
      .notNull()
      .references(() => skillGroups.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("skills_group_order_idx").on(table.groupId, table.order)]
)

export const blogCategories = pgTable(
  "blog_categories",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    parentId: text("parent_id").references(
      (): AnyPgColumn => blogCategories.id,
      {
        onDelete: "set null",
      }
    ),
    order: integer("order").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("blog_categories_parent_idx").on(table.parentId)]
)

export const blogs = pgTable(
  "blogs",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    slug: text("slug").notNull().unique(),
    categoryId: text("category_id").references(() => blogCategories.id, {
      onDelete: "set null",
    }),
    status: blogStatusEnum("status").default("DRAFT").notNull(),
    publishedAt: timestamp("published_at"),
    coverImage: text("cover_image"),
    readingTime: integer("reading_time"),
    tags: text("tags").array().default([]).notNull(),
    viewCount: integer("view_count").default(0).notNull(),
    favoriteCount: integer("favorite_count").default(0).notNull(),
    shareCount: integer("share_count").default(0).notNull(),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id),
    translations: jsonb("translations").$type<Translations<BlogTx>>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("blogs_status_published_idx").on(table.status, table.publishedAt),
    index("blogs_slug_idx").on(table.slug),
  ]
)

export const messages = pgTable(
  "messages",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject"),
    body: text("body").notNull(),
    status: messageStatusEnum("status").default("UNREAD").notNull(),
    sessionId: text("session_id"),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    readAt: timestamp("read_at"),
  },
  (table) => [
    index("messages_status_created_idx").on(table.status, table.createdAt),
  ]
)

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    email: text("email").notNull().unique(),
    status: newsletterStatusEnum("status").default("ACTIVE").notNull(),
    locale: text("locale"),
    sessionId: text("session_id"),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    subscribedAt: timestamp("subscribed_at").defaultNow().notNull(),
    unsubscribedAt: timestamp("unsubscribed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("newsletter_subscribers_status_created_idx").on(
      table.status,
      table.createdAt
    ),
  ]
)

export const comments = pgTable(
  "comments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    blogId: text("blog_id")
      .notNull()
      .references(() => blogs.id, { onDelete: "cascade" }),
    parentId: text("parent_id").references((): AnyPgColumn => comments.id, {
      onDelete: "cascade",
    }),
    authorName: text("author_name").notNull(),
    authorEmail: text("author_email").notNull(),
    authorWebsite: text("author_website"),
    body: text("body").notNull(),
    status: commentStatusEnum("status").default("PENDING").notNull(),
    isAiReply: boolean("is_ai_reply").default(false).notNull(),
    aiModel: text("ai_model"),
    sessionId: text("session_id"),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("comments_blog_status_created_idx").on(
      table.blogId,
      table.status,
      table.createdAt
    ),
    index("comments_parent_idx").on(table.parentId),
    index("comments_status_created_idx").on(table.status, table.createdAt),
    index("comments_is_ai_reply_idx").on(table.isAiReply),
  ]
)

/* ─── Relations ───────────────────────────────────────────── */

export const usersRelations = relations(users, ({ many }) => ({
  blogs: many(blogs),
}))

export const skillGroupsRelations = relations(skillGroups, ({ many }) => ({
  skills: many(skills),
}))

export const skillsRelations = relations(skills, ({ one }) => ({
  group: one(skillGroups, {
    fields: [skills.groupId],
    references: [skillGroups.id],
  }),
}))

export const blogCategoriesRelations = relations(
  blogCategories,
  ({ one, many }) => ({
    parent: one(blogCategories, {
      fields: [blogCategories.parentId],
      references: [blogCategories.id],
      relationName: "blog_category_children",
    }),
    children: many(blogCategories, {
      relationName: "blog_category_children",
    }),
    blogs: many(blogs),
  })
)

export const blogsRelations = relations(blogs, ({ one, many }) => ({
  author: one(users, {
    fields: [blogs.authorId],
    references: [users.id],
  }),
  category: one(blogCategories, {
    fields: [blogs.categoryId],
    references: [blogCategories.id],
  }),
  comments: many(comments),
}))

export const commentsRelations = relations(comments, ({ one, many }) => ({
  blog: one(blogs, {
    fields: [comments.blogId],
    references: [blogs.id],
  }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: "comment_replies",
  }),
  replies: many(comments, {
    relationName: "comment_replies",
  }),
}))

/* ─── Quiz Questions Table ────────────────────────────────── */

export const quizQuestions = pgTable(
  "quiz_questions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    category: text("category").notNull(),
    questionId: text("question_id").notNull(),
    questionEn: text("question_en").notNull(),
    optionsId: jsonb("options_id").notNull(),
    optionsEn: jsonb("options_en").notNull(),
    answerIndex: integer("answer_index").notNull(),
    explanationId: text("explanation_id").notNull(),
    explanationEn: text("explanation_en").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("quiz_questions_category_idx").on(table.category),
    index("quiz_questions_created_at_idx").on(table.createdAt),
  ]
)

/* ─── Game Comments Table ─────────────────────────────────── */

export const gameComments = pgTable(
  "game_comments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    gameSlug: text("game_slug").notNull(),
    parentId: text("parent_id").references((): AnyPgColumn => gameComments.id, {
      onDelete: "cascade",
    }),
    authorName: text("author_name").notNull(),
    body: text("body").notNull(),
    status: text("status").default("APPROVED").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("game_comments_slug_created_idx").on(table.gameSlug, table.createdAt),
    index("game_comments_parent_idx").on(table.parentId),
  ]
)

/* ─── Game Rooms Table (Persisted across refreshes) ───────── */

export const gameRooms = pgTable(
  "game_rooms",
  {
    code: text("code").primaryKey(),
    gameSlug: text("game_slug").notNull(),
    fen: text("fen").notNull(),
    history: jsonb("history").default([]).notNull(),
    players: jsonb("players").default([]).notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("game_rooms_slug_updated_idx").on(table.gameSlug, table.updatedAt),
  ]
)
