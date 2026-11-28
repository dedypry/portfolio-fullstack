import crypto from "node:crypto";
import path from "node:path";
import sharp from "sharp";
import { ServiceError } from "../../utils/errors";
import {
  ALLOWED_UPLOAD_TYPES,
  MAX_UPLOAD_BYTES,
  type UploadResult,
} from "./model";

const UPLOADS_ROOT = import.meta.dir.endsWith(`${path.sep}dist`)
  ? path.resolve(import.meta.dir, "../uploads")
  : path.resolve(import.meta.dir, "../../../uploads");

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  baseFolder: string;
}

interface CloudinaryUploadResponse {
  secure_url?: string;
  public_id?: string;
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
  error?: { message?: string };
}

interface CloudinaryDestroyResponse {
  result?: string;
  error?: { message?: string };
}

function getCloudinaryConfig(): CloudinaryConfig {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const baseFolder = (
    process.env.CLOUDINARY_FOLDER ||
    process.env.CLOUDINARY_UPLOAD_PRESET ||
    "uploads"
  )
    .trim()
    .replace(/^\/+|\/+$/g, "");

  if (!cloudName || !apiKey || !apiSecret) {
    throw new ServiceError(
      500,
      "Cloudinary credentials are not configured in backend/.env."
    );
  }

  return { cloudName, apiKey, apiSecret, baseFolder };
}

function signCloudinaryParams(
  params: Record<string, string>,
  apiSecret: string
): string {
  const toSign = Object.entries(params)
    .filter(([, v]) => v.length > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${toSign}${apiSecret}`)
    .digest("hex");
}

async function compressToWebp(
  buffer: Buffer,
  mimeType: string
): Promise<{ buffer: Buffer; mimeType: string; ext: string }> {
  if (mimeType === "image/svg+xml") {
    return { buffer, mimeType, ext: "svg" };
  }

  const webpBuffer = await sharp(buffer, { animated: mimeType === "image/gif" })
    .rotate()
    .resize({
      width: 1920,
      height: 1920,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 80, effort: 4 })
    .toBuffer();

  return {
    buffer: webpBuffer,
    mimeType: "image/webp",
    ext: "webp",
  };
}

function sanitizeFolder(customFolder: string | undefined, baseFolder: string) {
  const now = new Date();
  const yyyy = now.getFullYear().toString();
  const mm = String(now.getMonth() + 1).padStart(2, "0");

  if (!customFolder || !customFolder.trim()) {
    return `${baseFolder}/${yyyy}/${mm}`;
  }

  const cleaned = customFolder
    .trim()
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/^\/+|\/+$/g, "");

  return cleaned || `${baseFolder}/${yyyy}/${mm}`;
}

export abstract class UploadService {
  static async saveImage(
    file: unknown,
    customFolder?: string
  ): Promise<UploadResult> {
    if (!(file instanceof File)) {
      throw new ServiceError(400, "No file provided");
    }

    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      throw new ServiceError(415, `Unsupported type: ${file.type}`);
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      throw new ServiceError(
        413,
        `File too large (max ${MAX_UPLOAD_BYTES / 1024 / 1024}MB).`
      );
    }

    const config = getCloudinaryConfig();
    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const compressed = await compressToWebp(rawBuffer, file.type);

    const folder = sanitizeFolder(customFolder, config.baseFolder);
    const random = crypto.randomBytes(6).toString("hex");
    const publicId = `${Date.now()}-${random}`;
    const timestamp = String(Math.floor(Date.now() / 1000));

    const signature = signCloudinaryParams(
      {
        folder,
        public_id: publicId,
        timestamp,
      },
      config.apiSecret
    );

    const form = new FormData();
    form.append(
      "file",
      new Blob([new Uint8Array(compressed.buffer)], {
        type: compressed.mimeType,
      }),
      `${publicId}.${compressed.ext}`
    );
    form.append("folder", folder);
    form.append("public_id", publicId);
    form.append("timestamp", timestamp);
    form.append("api_key", config.apiKey);
    form.append("signature", signature);

    const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`;
    const response = await fetch(endpoint, {
      method: "POST",
      body: form,
    });

    const data = (await response.json()) as CloudinaryUploadResponse;
    if (!response.ok || !data.secure_url || !data.public_id) {
      throw new ServiceError(
        502,
        data.error?.message ?? "Cloudinary upload failed"
      );
    }

    return {
      url: data.secure_url,
      publicId: data.public_id,
      format: data.format ?? compressed.ext,
      size: data.bytes ?? compressed.buffer.length,
      originalSize: file.size,
      width: data.width ?? null,
      height: data.height ?? null,
      type: compressed.mimeType,
    };
  }

  static async deleteImage(
    publicId: string
  ): Promise<{ ok: boolean; result: string }> {
    const config = getCloudinaryConfig();
    const timestamp = String(Math.floor(Date.now() / 1000));

    const signature = signCloudinaryParams(
      {
        public_id: publicId,
        timestamp,
      },
      config.apiSecret
    );

    const form = new FormData();
    form.append("public_id", publicId);
    form.append("timestamp", timestamp);
    form.append("api_key", config.apiKey);
    form.append("signature", signature);

    const endpoint = `https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`;
    const response = await fetch(endpoint, {
      method: "POST",
      body: form,
    });

    const data = (await response.json()) as CloudinaryDestroyResponse;
    if (!response.ok || (data.result !== "ok" && data.result !== "not found")) {
      throw new ServiceError(
        502,
        data.error?.message ?? "Cloudinary delete failed"
      );
    }

    return {
      ok: true,
      result: data.result ?? "ok",
    };
  }

  static async readUpload(wildcard: string) {
    const resolved = path.resolve(UPLOADS_ROOT, wildcard);

    if (
      resolved !== UPLOADS_ROOT &&
      !resolved.startsWith(UPLOADS_ROOT + path.sep)
    ) {
      throw new ServiceError(403, "Forbidden");
    }

    const file = Bun.file(resolved);
    if (!(await file.exists())) {
      throw new ServiceError(404, "Not found");
    }

    return file;
  }
}
