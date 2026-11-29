import { Elysia } from "elysia"
import { authGuard } from "../../plugins/authGuard"
import { parseInput } from "../../utils/errors"
import {
  getOrCreateSessionId,
  getRequestIp,
  hashIdentifier,
  type ElysiaCookieJar,
} from "../../utils/tracking"
import { newsletterSubscribeSchema } from "./model"
import { NewsletterService } from "./service"

const publicNewsletterRoutes = new Elysia().post(
  "/newsletter/subscribe",
  async ({ body, cookie, request, set }) => {
    const input = parseInput(newsletterSubscribeSchema, body)
    const sessionId = getOrCreateSessionId(cookie as unknown as ElysiaCookieJar)
    const ipHash = hashIdentifier(getRequestIp(request))
    const userAgent = request.headers.get("user-agent")?.slice(0, 300) ?? null

    const result = await NewsletterService.subscribe({
      input,
      sessionId,
      ipHash,
      userAgent,
    })
    set.status = 201
    return result
  }
)

const adminNewsletterRoutes = new Elysia({ prefix: "/admin" })
  .use(authGuard)
  .get("/newsletter-subscribers", async ({ query }) => ({
    items: await NewsletterService.listSubscribers(query.status),
  }))
  .delete("/newsletter-subscribers/:id", async ({ params }) => {
    await NewsletterService.deleteSubscriber(params.id)
    return { ok: true }
  })

export const newsletterModule = new Elysia()
  .use(publicNewsletterRoutes)
  .use(adminNewsletterRoutes)