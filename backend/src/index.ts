import path from "node:path"
import { config as loadEnv } from "dotenv"
import { cors } from "@elysiajs/cors"
import { Elysia } from "elysia"
import { checkDbConnection } from "./db"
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
console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
)
