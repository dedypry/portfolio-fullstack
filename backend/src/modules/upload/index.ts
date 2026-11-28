import { Elysia } from "elysia";
import { authGuard } from "../../plugins/authGuard";
import { parseInput } from "../../utils/errors";
import { deleteUploadSchema } from "./model";
import { UploadService } from "./service";

const adminUploadRoutes = new Elysia()
  .use(authGuard)
  .post("/upload", async ({ request }) => {
    const form = await request.formData();
    const file = form.get("file");
    const folderRaw = form.get("folder");
    const folder = typeof folderRaw === "string" ? folderRaw : undefined;
    return UploadService.saveImage(file, folder);
  })
  .delete("/upload", ({ body }) => {
    const { publicId } = parseInput(deleteUploadSchema, body);
    return UploadService.deleteImage(publicId);
  });

const publicUploadRoutes = new Elysia().get("/uploads/*", async ({ params }) => {
  const file = await UploadService.readUpload(params["*"] ?? "");
  return new Response(file);
});

export const uploadModule = new Elysia()
  .use(publicUploadRoutes)
  .use(adminUploadRoutes);
