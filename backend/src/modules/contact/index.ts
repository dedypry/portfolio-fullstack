import { Elysia } from "elysia";
import { authGuard } from "../../plugins/authGuard";
import { parseInput } from "../../utils/errors";
import {
  getOrCreateSessionId,
  getRequestIp,
  hashIdentifier,
  type ElysiaCookieJar,
} from "../../utils/tracking";
import { contactSubmitSchema, messageStatusUpdateSchema } from "./model";
import { ContactService } from "./service";

const publicContactRoutes = new Elysia().post(
  "/contact",
  async ({ body, cookie, request, set }) => {
    const input = parseInput(contactSubmitSchema, body);
    const sessionId = getOrCreateSessionId(cookie as unknown as ElysiaCookieJar);
    const ipHash = hashIdentifier(getRequestIp(request));
    const userAgent = request.headers.get("user-agent")?.slice(0, 300) ?? null;

    const result = await ContactService.submitMessage({
      input,
      sessionId,
      ipHash,
      userAgent,
    });
    set.status = 201;
    return result;
  }
);

const adminContactRoutes = new Elysia({ prefix: "/admin" })
  .use(authGuard)
  .get("/messages", async ({ query }) => ({
    items: await ContactService.listMessages(query.status),
  }))
  .post("/messages/mark-all-read", async () => {
    await ContactService.markAllRead();
    return { ok: true };
  })
  .patch("/messages/:id", async ({ params, body }) => {
    const { status } = parseInput(messageStatusUpdateSchema, body);
    return { item: await ContactService.updateStatus(params.id, status) };
  })
  .delete("/messages/:id", async ({ params }) => {
    await ContactService.deleteMessage(params.id);
    return { ok: true };
  });

export const contactModule = new Elysia()
  .use(publicContactRoutes)
  .use(adminContactRoutes);
