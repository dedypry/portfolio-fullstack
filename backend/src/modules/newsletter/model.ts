import { z } from "zod"

export const newsletterSubscribeSchema = z.object({
  email: z.string().trim().email("Invalid email address"),
  locale: z.enum(["en", "id"]).optional(),
  website: z.string().optional(),
})

export type NewsletterSubscribeInput = z.infer<typeof newsletterSubscribeSchema>

export interface AdminNewsletterSubscriber {
  id: string
  email: string
  status: "ACTIVE" | "UNSUBSCRIBED"
  locale: string | null
  subscribedAt: string
  unsubscribedAt: string | null
  createdAt: string
}