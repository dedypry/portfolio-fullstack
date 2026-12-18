import { db } from "./index"
import { blogs } from "./schema"
import { inArray } from "drizzle-orm"

async function main() {
  const slugs = [
    "agentic-development-harness-architecture-bun-verification-2026",
    "context-window-compression-graph-rag-multi-agent-swarms-2026",
    "enterprise-agentic-platform-harness-governance-transformation-2026",
    "software-engineer-career-evolution-verification-architect-2026",
    "hifz-al-mal-la-dhara-etika-keamanan-perangkat-lunak-ai-2026"
  ]

  const results = await db.query.blogs.findMany({
    where: inArray(blogs.slug, slugs),
    with: {
      category: true
    }
  })

  console.log(`Found ${results.length} published blogs in DB for 2026-12-16:`)
  for (const b of results) {
    console.log(`- [${b.category.name}] ${b.translations?.id?.title}`)
    console.log(`  Slug: ${b.slug}`)
    console.log(`  Reading Time: ${b.readingTime} min`)
    console.log(`  PublishedAt: ${b.publishedAt}`)
  }
}

main().catch(console.error)
