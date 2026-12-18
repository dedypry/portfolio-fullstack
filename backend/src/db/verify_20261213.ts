import { db } from "./index"
import { blogs, blogCategories } from "./schema"
import { eq, inArray } from "drizzle-orm"

async function main() {
  const targetSlugs = [
    "harness-engineering-context-driven-runtime-knowledge-as-code-2026",
    "multi-agent-integration-a2a-mcp-subsystems-governance-2026",
    "pergeseran-bottleneck-sdlc-2026-review-amplification-verification-debt",
    "code-producer-ke-system-orchestrator-roadmap-engineer-2026",
    "prinsip-al-adl-al-masuliyyah-auditability-automated-decision-systems-2026"
  ]

  const records = await db.query.blogs.findMany({
    where: inArray(blogs.slug, targetSlugs),
    with: {
      category: true,
    },
  })

  console.log(`Found ${records.length} published records in DB:`)
  for (const r of records) {
    const translations = r.translations as any
    const idContent = translations?.id?.content || ""
    const enContent = translations?.en?.content || ""
    const idWords = idContent.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length
    const enWords = enContent.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length

    console.log(`- Slug: ${r.slug}`)
    console.log(`  Category: ${r.category?.name}`)
    console.log(`  Status: ${r.status}`)
    console.log(`  Reading Time: ${r.readingTime} min`)
    console.log(`  ID Title: ${translations?.id?.title}`)
    console.log(`  ID Word Count: ${idWords} words`)
    console.log(`  EN Word Count: ${enWords} words`)

    // Ensure no img tags in content
    if (idContent.includes("<img") || enContent.includes("<img")) {
      console.error(`ERROR: Found <img> tag inside content of slug ${r.slug}!`)
      process.exit(1)
    }
  }

  if (records.length === 5) {
    console.log("Verification SUCCESSFUL! All 5 articles exist, are correctly stored, and contain NO internal <img> tags.")
  } else {
    console.error(`Verification FAILED! Found ${records.length} of 5 articles.`)
    process.exit(1)
  }
}

main().catch((err) => {
  console.error("Error in verification:", err)
  process.exit(1)
})
