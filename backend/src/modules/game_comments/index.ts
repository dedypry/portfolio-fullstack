import { Elysia, t } from "elysia"
import { db } from "../../db"
import { gameComments } from "../../db/schema"
import { desc, eq } from "drizzle-orm"
import { broadcastGameCommentEvent } from "../../utils/wsBroadcast"

export interface GameCommentNode {
  id: string
  gameSlug: string
  parentId: string | null
  authorName: string
  body: string
  createdAt: string
  replies: GameCommentNode[]
}

export const gameCommentsModule = new Elysia({ prefix: "/api/games" })
  // GET /api/games/:slug/comments
  .get("/:slug/comments", async ({ params }) => {
    const slug = params.slug.trim().toLowerCase()

    // Fetch all comments for this game slug ordered by createdAt DESC (newest first)
    const rows = await db
      .select()
      .from(gameComments)
      .where(eq(gameComments.gameSlug, slug))
      .orderBy(desc(gameComments.createdAt))

    // Build nested tree (parents + replies)
    const map = new Map<string, GameCommentNode>()
    const rootNodes: GameCommentNode[] = []

    for (const r of rows) {
      const node: GameCommentNode = {
        id: r.id,
        gameSlug: r.gameSlug,
        parentId: r.parentId,
        authorName: r.authorName,
        body: r.body,
        createdAt: r.createdAt.toISOString(),
        replies: [],
      }
      map.set(r.id, node)
    }

    // Attach children to parents
    for (const node of map.values()) {
      if (node.parentId && map.has(node.parentId)) {
        map.get(node.parentId)!.replies.push(node)
      } else {
        rootNodes.push(node)
      }
    }

    return {
      success: true,
      count: rows.length,
      data: rootNodes,
    }
  })
  // POST /api/games/:slug/comments
  .post(
    "/:slug/comments",
    async ({ params, body, set }) => {
      const slug = params.slug.trim().toLowerCase()
      const authorName = body.authorName.trim()
      const commentBody = body.body.trim()
      const parentId = body.parentId?.trim() || null

      if (!authorName || !commentBody) {
        set.status = 400
        return {
          success: false,
          error: "Nama dan komentar wajib diisi!",
        }
      }

      const [inserted] = await db
        .insert(gameComments)
        .values({
          gameSlug: slug,
          parentId,
          authorName,
          body: commentBody,
          status: "APPROVED",
        })
        .returning()

      if (!inserted) {
        set.status = 500
        return { success: false, error: "Gagal menyimpan komentar." }
      }

      const newCommentNode: GameCommentNode = {
        id: inserted.id,
        gameSlug: inserted.gameSlug,
        parentId: inserted.parentId,
        authorName: inserted.authorName,
        body: inserted.body,
        createdAt: inserted.createdAt.toISOString(),
        replies: [],
      }

      // Broadcast realtime event
      broadcastGameCommentEvent(slug, {
        type: "new_comment",
        comment: newCommentNode,
      })

      return {
        success: true,
        data: newCommentNode,
      }
    },
    {
      body: t.Object({
        authorName: t.String(),
        body: t.String(),
        parentId: t.Optional(t.String()),
      }),
    }
  )
