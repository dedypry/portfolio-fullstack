import { db } from "./index"
import { blogs } from "./schema"
import { desc } from "drizzle-orm"

async function verify() {
  const latest = await db.query.blogs.findMany({
    limit: 5,
    orderBy: [desc(blogs.createdAt)],
    with: { category: true },
  })
  console.log("Verified latest 5 blogs in database:")
  for (const b of latest) {
    console.log(`- ${b.slug} (${b.category?.name})`)
  }
  process.exit(0)
}

verify()
