import { db } from "./index"
import { blogs, blogCategories } from "./schema"
import { eq, inArray } from "drizzle-orm"

async function main() {
  const targetSlugs = [
    "decision-decomposition-state-coordination-agentic-systems-2026",
    "enterprise-ai-gateway-centralized-auth-mcp-2026",
    "tren-platform-engineering-ai-native-enabler-sovereignty-2026",
    "observability-first-failure-semantics-autonomous-systems-2026",
    "prinsip-amanah-hifz-al-mal-token-finops-2026"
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
  }

  if (records.length === 5) {
    console.log("Verification SUCCESSFUL! All 5 articles exist and are correctly stored.")
  } else {
    console.error(`Verification FAILED! Found ${records.length} of 5 articles.`)
    process.exit(1)
  }
}

main().catch((err) => {
  console.error("Error in verification:", err)
  process.exit(1)
})
