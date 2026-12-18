import path from "node:path"
import { config as loadEnv } from "dotenv"
import { cors } from "@elysiajs/cors"
import { Elysia, t } from "elysia"
import { checkDbConnection, db } from "./db"
import { gameRooms } from "./db/schema"
import { eq } from "drizzle-orm"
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
import { quizModule } from "./modules/quiz"
import { gameCommentsModule } from "./modules/game_comments"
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

interface ChessOnlinePlayer {
  id: string
  name: string
  color: "w" | "b"
  ws: unknown
}

interface ChessOnlineRoom {
  code: string
  players: ChessOnlinePlayer[]
  fen: string
  history: unknown[]
}

const chessOnlineRooms = new Map<string, ChessOnlineRoom>()

function getPublicPlayers(room: ChessOnlineRoom) {
  return room.players.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
  }))
}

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
      name: t.Optional(t.String()),
      color: t.Optional(t.String()),
    }),
    async open(ws) {
      const roomCode = ws.data.query.room?.trim().toLowerCase()
      if (!roomCode) return

      const playerName = (ws.data.query.name || "Player").trim() || "Player"
      const preferredColor = ws.data.query.color === "b" ? "b" : "w"
      const clientId = Math.random().toString(36).substring(2, 9)

      let room = chessOnlineRooms.get(roomCode)

      if (!room) {
        // Try loading persisted room state from PostgreSQL database
        let initialFen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
        let initialHistory: string[] = []
        try {
          const [dbRoom] = await db.select().from(gameRooms).where(eq(gameRooms.code, roomCode))
          if (dbRoom) {
            initialFen = dbRoom.fen
            initialHistory = (dbRoom.history as string[]) || []
          }
        } catch {
          // fallback
        }

        room = {
          code: roomCode,
          players: [],
          fen: initialFen,
          history: initialHistory,
        }
        chessOnlineRooms.set(roomCode, room)
      }

      if (room.players.length >= 2) {
        ws.send(
          JSON.stringify({
            type: "error",
            message: "Room sudah penuh! (Maksimal 2 pemain)",
          })
        )
        ws.close()
        return
      }

      // Assign color: if 1st player, use preferredColor; if 2nd player, use opposite of 1st player
      let assignedColor: "w" | "b" = preferredColor
      if (room.players.length === 1) {
        const firstPlayer = room.players[0]!
        assignedColor = firstPlayer.color === "w" ? "b" : "w"
      }

      const newPlayer: ChessOnlinePlayer = {
        id: clientId,
        name: playerName,
        color: assignedColor,
        ws,
      }

      room.players.push(newPlayer)
      ws.subscribe(`chess:${roomCode}`)

      // Send welcome message to newly joined player with current FEN state
      ws.send(
        JSON.stringify({
          type: "welcome",
          playerId: clientId,
          color: assignedColor,
          players: getPublicPlayers(room),
          fen: room.fen,
          history: room.history,
        })
      )

      // Broadcast updated player list
      app.server?.publish(
        `chess:${roomCode}`,
        JSON.stringify({
          type: "players_update",
          players: getPublicPlayers(room),
        })
      )

      console.log(
        `[Elysia WS Chess] ${playerName} (${assignedColor}) joined room ${roomCode}. Total: ${room.players.length}`
      )
    },
    close(ws) {
      const roomCode = ws.data.query.room?.trim().toLowerCase()
      if (!roomCode) return

      const room = chessOnlineRooms.get(roomCode)
      if (room) {
        ws.unsubscribe(`chess:${roomCode}`)
        room.players = room.players.filter((p) => p.ws !== ws)

        // Keep room state in memory & DB so refreshing does NOT wipe game state!
        app.server?.publish(
          `chess:${roomCode}`,
          JSON.stringify({
            type: "players_update",
            players: getPublicPlayers(room),
          })
        )
      }
    },
    message(ws, message) {
      const roomCode = ws.data.query.room?.trim().toLowerCase()
      if (!roomCode || !message) return

      const room = chessOnlineRooms.get(roomCode)
      try {
        const parsed = typeof message === "string" ? JSON.parse(message) : message
        if (room && parsed) {
          if (parsed.fen) {
            room.fen = parsed.fen
          }
          if (Array.isArray(parsed.history)) {
            room.history = parsed.history
          }
          if (parsed.type === "reset") {
            room.fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
            room.history = []
          }

          // Persist room state to PostgreSQL database asynchronously
          db.insert(gameRooms)
            .values({
              code: roomCode,
              gameSlug: "chess",
              fen: room.fen,
              history: room.history,
            })
            .onConflictDoUpdate({
              target: gameRooms.code,
              set: {
                fen: room.fen,
                history: room.history,
                updatedAt: new Date(),
              },
            })
            .catch(() => {})
        }
      } catch {
        // ignore
      }

      app.server?.publish(
        `chess:${roomCode}`,
        typeof message === "string" ? message : JSON.stringify(message)
      )
    },
  })
  .ws("/ws/quiz", {
    query: t.Object({
      room: t.String(),
      name: t.Optional(t.String()),
    }),
    open(ws) {
      const roomCode = ws.data.query.room?.trim().toLowerCase()
      if (!roomCode) return
      const playerName = (ws.data.query.name || "Player").trim() || "Player"
      const clientId = Math.random().toString(36).substring(2, 9)

      ws.subscribe(`quiz:${roomCode}`)
      console.log(`[Elysia WS Quiz] ${playerName} (${clientId}) joined quiz room ${roomCode}`)

      ws.send(
        JSON.stringify({
          type: "welcome",
          playerId: clientId,
          name: playerName,
        })
      )
    },
    close(ws) {
      const roomCode = ws.data.query.room?.trim().toLowerCase()
      if (roomCode) {
        ws.unsubscribe(`quiz:${roomCode}`)
      }
    },
    message(ws, message) {
      const roomCode = ws.data.query.room?.trim().toLowerCase()
      if (roomCode && message) {
        app.server?.publish(
          `quiz:${roomCode}`,
          typeof message === "string" ? message : JSON.stringify(message)
        )
      }
    },
  })
  .get("/api/youtube/oauth/callback", async ({ query, set }) => {
    const code = query.code
    if (!code) {
      set.headers["content-type"] = "text/html; charset=utf-8"
      return `<div style="font-family:sans-serif;padding:40px;text-align:center;background:#0f172a;color:#fff;"><h2>❌ Kode Otorisasi Tidak Ditemukan</h2></div>`
    }
    try {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code: String(code),
          client_id: process.env.YOUTUBE_CLIENT_ID || "",
          client_secret: process.env.YOUTUBE_CLIENT_SECRET || "",
          redirect_uri: "https://dedypry.site/api/youtube/oauth/callback",
          grant_type: "authorization_code",
        }),
      })
      const tokenData = (await tokenRes.json()) as Record<string, unknown>
      if (tokenData && tokenData.access_token) {
        await Bun.write(
          "/root/clip-hunter-cli/token.json",
          JSON.stringify(tokenData, null, 2)
        )
        set.headers["content-type"] = "text/html; charset=utf-8"
        return `
          <div style="font-family:sans-serif;padding:40px;text-align:center;background:#0f172a;color:#fff;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;">
            <div style="font-size:64px;margin-bottom:16px;">🎉</div>
            <h1 style="color:#34d399;margin-bottom:8px;">Otorisasi YouTube Berhasil!</h1>
            <p style="color:#94a3b8;max-width:500px;line-height:1.6;">
              Token otorisasi berhasil dibuat dan disimpan ke <code>token.json</code> di Clip Hunter. Anda dapat menutup halaman ini.
            </p>
          </div>
        `
      }
      set.headers["content-type"] = "text/html; charset=utf-8"
      return `<div style="font-family:sans-serif;padding:40px;text-align:center;background:#0f172a;color:#fff;"><h2>❌ Gagal Menukar Token: ${JSON.stringify(tokenData)}</h2></div>`
    } catch (err) {
      set.headers["content-type"] = "text/html; charset=utf-8"
      return `<div style="font-family:sans-serif;padding:40px;text-align:center;"><h2>❌ Error: ${String(err)}</h2></div>`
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
  .use(quizModule)
  .use(gameCommentsModule)

export type App = typeof app

const port = Number(process.env.PORT) || 3000
app.listen(port)
setWsServer(app.server)
console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
)
