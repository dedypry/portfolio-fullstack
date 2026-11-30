import path from "node:path"
import { config as loadEnv } from "dotenv"
import { cors } from "@elysiajs/cors"
import { Elysia, t } from "elysia"
import { checkDbConnection } from "./db"
import { setWsServer } from "./utils/wsBroadcast"
import { aiModule } from "./modules/ai"
import { authModule } from "./modules/auth"
import { blogModule } from "./modules/blog"
import { chatModule } from "./modules/chat"
import { contactModule } from "./modules/contact"
import { newsletterModule } from "./modules/newsletter"
import { dashboardModule } from "./modules/dashboard"
import { portfolioModule } from "./modules/portfolio"
import { uploadModule } from "./modules/upload"
import { jwtPlugin } from "./plugins/jwt"
import { ServiceError } from "./utils/errors"

loadEnv({ path: path.resolve(import.meta.dir, "../.env") })

const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
  "https://dedypry.site",
  "http://dedypry.site",
  "https://admin.dedypry.site",
  "http://admin.dedypry.site",
  "https://api.dedypry.site",
  "https://dedypry.id",
]
const envOrigins = (process.env.CORS_ORIGINS ?? "")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean)
const allowedOrigins = Array.from(new Set([...DEFAULT_ORIGINS, ...envOrigins]))

export const app = new Elysia()
  .onError({ as: "global" }, ({ error, set }) => {
    if (error instanceof ServiceError) {
      set.status = error.status
      return { error: error.message }
    }
  })
  .use(
    cors({
      origin: (request: Request): boolean => {
        const origin = request.headers.get("origin")
        if (!origin) return true
        if (allowedOrigins.includes(origin)) return true
        return /^https?:\/\/([a-z0-9-]+\.)*(dedypry\.site|dedypry\.id)(:\d+)?$/i.test(
          origin
        )
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Accept-Language"],
    })
  )
  .use(jwtPlugin)
  .get("/", () => "dedypry API")
  .get("/health", async ({ set }) => {
    try {
      await checkDbConnection()
      return { status: "ok", database: "connected" }
    } catch {
      set.status = 503
      return { status: "error", database: "disconnected" }
    }
  })
  .ws("/ws/comments", {
    query: t.Object({
      slug: t.String(),
    }),
    open(ws) {
      const slug = ws.data.query.slug
      if (slug) {
        ws.subscribe(`blog:${slug}`)
        console.log(`[Elysia WS] Client subscribed to blog:${slug}`)
      }
    },
    close(ws) {
      const slug = ws.data.query.slug
      if (slug) {
        ws.unsubscribe(`blog:${slug}`)
        console.log(`[Elysia WS] Client unsubscribed from blog:${slug}`)
      }
    },
    message(ws, message) {
      if (message === "ping") {
        ws.send(JSON.stringify({ type: "pong" }))
      }
    },
  })
  .ws("/ws/chess", {
    query: t.Object({
      room: t.String(),
    }),
    open(ws) {
      const room = ws.data.query.room
      if (room) {
        ws.subscribe(`chess:${room}`)
        console.log(`[Elysia WS Chess] Client joined room chess:${room}`)
      }
    },
    close(ws) {
      const room = ws.data.query.room
      if (room) {
        ws.unsubscribe(`chess:${room}`)
        console.log(`[Elysia WS Chess] Client left room chess:${room}`)
      }
    },
    message(ws, message) {
      const room = ws.data.query.room
      if (room && message) {
        app.server?.publish(
          `chess:${room}`,
          typeof message === "string" ? message : JSON.stringify(message)
        )
      }
    },
  })
  .use(authModule)
  .use(portfolioModule)
  .use(blogModule)
  .use(contactModule)
  .use(newsletterModule)
  .use(chatModule)
  .use(aiModule)
  .use(uploadModule)
  .use(dashboardModule)

export type App = typeof app

const port = Number(process.env.PORT) || 3000
app.listen(port)
setWsServer(app.server)
console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
)
