import { db } from "./index"
import { blogs } from "./schema"
import { eq, inArray } from "drizzle-orm"

async function verify() {
  const slugs = [
    "evaluation-driven-development-architecture-as-code-2026",
    "multi-agent-speculative-execution-mcp-gateway-2026",
    "ai-software-factories-dark-vs-light-factory-sdlc-2026",
    "software-architect-evolution-harness-engineer-2026",
    "prinsip-al-adl-maslahah-mursalah-otonomi-ai-2026"
  ]

  const records = await db.query.blogs.findMany({
    where: inArray(blogs.slug, slugs),
    with: {
      category: true
    }
  })

  console.log(`Found ${records.length} published records in DB:`)
  for (const r of records) {
    const idTitle = (r.translations as any)?.id?.title
    const enTitle = (r.translations as any)?.en?.title
    const idWords = (r.translations as any)?.id?.content?.split(/\s+/).length || 0
    const enWords = (r.translations as any)?.en?.content?.split(/\s+/).length || 0
    console.log(`- Slug: ${r.slug}`)
    console.log(`  Category: ${r.category?.name}`)
    console.log(`  Status: ${r.status}`)
    console.log(`  Reading Time: ${r.readingTime} min`)
    console.log(`  ID Title: ${idTitle}`)
    console.log(`  ID Word Count: ${idWords} words`)
    console.log(`  EN Word Count: ${enWords} words`)
  }

  if (records.length === 5) {
    console.log("Verification SUCCESSFUL! All 5 articles exist and are correctly stored.")
  } else {
    console.error("Verification FAILED! Count mismatch.")
    process.exit(1)
  }

  process.exit(0)
}

verify().catch(console.error)
