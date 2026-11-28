import { z } from "zod";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const ALLOWED_UPLOAD_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/svg+xml",
]);

export const deleteUploadSchema = z.object({
  publicId: z.string().min(1),
});

export interface UploadResult {
  url: string;
  publicId: string;
  format: string;
  size: number;
  originalSize: number;
  width: number | null;
  height: number | null;
  type: string;
}
