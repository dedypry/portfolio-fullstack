import { z } from "zod";

export const contactSubmitSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(120),
  subject: z
    .string()
    .trim()
    .max(160)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  body: z.string().trim().min(5).max(4000),
  website: z.string().optional(),
});

export type ContactSubmitInput = z.infer<typeof contactSubmitSchema>;

export const messageStatusUpdateSchema = z.object({
  status: z.enum(["UNREAD", "READ", "ARCHIVED"]),
});
