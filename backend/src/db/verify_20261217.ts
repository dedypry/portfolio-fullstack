import { db } from "./index"
import { blogs } from "./schema"
import { inArray } from "drizzle-orm"

async function main() {
  const slugs = [
    "microservices-to-agentic-distributed-systems-bun-typescript-2026",
    "agent-sandboxing-execution-isolation-ebpf-wasm-containers-2026",
    "mcp-a2a-linux-foundation-standardization-enterprise-impact-2026",
    "code-generation-to-verification-review-engineering-skills-2026",
    "etika-amanah-shura-pengawasan-ai-otonom-human-in-the-loop-2026"
  ]

  const results = await db.query.blogs.findMany({
    where: inArray(blogs.slug, slugs),
    with: {
      category: true
    }
  })

  console.log(`Found ${results.length} published blogs in DB for 2026-12-17:`)
  for (const b of results) {
    console.log(`- [${b.category.name}] ${b.translations?.id?.title}`)
    console.log(`  Slug: ${b.slug}`)
    console.log(`  Reading Time: ${b.readingTime} min`)
    console.log(`  PublishedAt: ${b.publishedAt}`)
  }
}

main().catch(console.error)
