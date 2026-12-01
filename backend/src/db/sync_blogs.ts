
import { db } from "./index";
import { sql } from "drizzle-orm";

async function syncToPrismaTable() {
  const syncQuery = sql`
    INSERT INTO "Blog" (
      "id", "slug", "status", "publishedAt", "coverImage", "readingTime",
      "tags", "viewCount", "favoriteCount", "shareCount", "authorId",
      "translations", "createdAt", "updatedAt"
    )
    SELECT
      id, slug, status::text::"BlogStatus", published_at, cover_image, reading_time,
      tags, view_count, favorite_count, share_count, author_id,
      translations, created_at, updated_at
    FROM blogs
    ON CONFLICT ("slug") DO UPDATE SET
      "status" = EXCLUDED."status",
      "publishedAt" = EXCLUDED."publishedAt",
      "coverImage" = EXCLUDED."coverImage",
      "readingTime" = EXCLUDED."readingTime",
      "tags" = EXCLUDED."tags",
      "translations" = EXCLUDED."translations",
      "updatedAt" = EXCLUDED."updatedAt";
  `;

  await db.execute(syncQuery);
  const count = await db.execute(sql`SELECT count(*) FROM "Blog";`);
  console.log("Synced successfully! Count in Blog table now:", count.rows[0].count);
}

syncToPrismaTable().then(() => process.exit(0)).catch(e => console.error("Sync error:", e));
