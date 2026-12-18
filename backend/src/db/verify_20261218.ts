import { db } from "./index"
import { blogs } from "./schema"
import { inArray } from "drizzle-orm"

async function main() {
  const targetSlugs = [
    "database-performance-optimization-bun-drizzle-prepared-statements-2026",
    "subsecond-ai-agent-inference-speculative-decoding-kv-cache-2026",
    "sovereign-cloud-edge-mesh-eu-ai-act-compliance-2026",
    "engineering-effectiveness-dora-metrics-architecture-velocity-ai-roi-2026",
    "sidq-tabayyun-etika-islam-autentisitas-informasi-ai-generatif-2026"
  ]

  const results = await db.query.blogs.findMany({
    where: inArray(blogs.slug, targetSlugs),
    with: {
      category: true
    }
  })

  console.log(`Found ${results.length} / 5 blogs in database.`)
  for (const b of results) {
    console.log(`- Slug: ${b.slug}`)
    console.log(`  Category: ${b.category?.name}`)
    console.log(`  Reading Time: ${b.readingTime} min`)
    console.log(`  Title ID: ${b.translations?.id?.title}`)
    console.log(`  Title EN: ${b.translations?.en?.title}`)
  }
}

main().then(() => process.exit(0)).catch((err) => { console.error(err); process.exit(1); })
