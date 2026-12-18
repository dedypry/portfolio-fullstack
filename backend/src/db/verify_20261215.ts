import { db } from "./index"
import { blogs } from "./schema"
import { inArray } from "drizzle-orm"

async function main() {
  const targetSlugs = [
    "ai-software-factory-agentic-engineering-platforms-idp-evolution-2026",
    "decoupled-live-multimodal-agent-architecture-webrtc-gemini-2026",
    "finos-calm-architecture-as-code-agentic-enterprise-governance-2026",
    "resilient-agentic-systems-engineering-10-architectural-patterns-2026",
    "etika-masuliyah-digital-systemic-governance-autonomi-ai-factory-2026",
  ]

  const records = await db.query.blogs.findMany({
    where: inArray(blogs.slug, targetSlugs),
    with: {
      category: true,
    },
  })

  console.log(`Found ${records.length} published records in DB:`)
  let allOk = true

  for (const r of records) {
    const tx = r.translations as any
    const idContent = tx?.id?.content || ""
    const enContent = tx?.en?.content || ""

    const idWords = idContent.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length
    const enWords = enContent.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length

    const hasImgInId = /<img[^>]*>/i.test(idContent)
    const hasImgInEn = /<img[^>]*>/i.test(enContent)

    console.log(`- Slug: ${r.slug}`)
    console.log(`  Category: ${r.category?.name}`)
    console.log(`  Status: ${r.status}`)
    console.log(`  Reading Time: ${r.readingTime} min`)
    console.log(`  ID Title: ${tx?.id?.title}`)
    console.log(`  ID Word Count: ${idWords} words`)
    console.log(`  EN Word Count: ${enWords} words`)

    if (hasImgInId || hasImgInEn) {
      console.error(`  [ERROR] Internal <img> tags detected in ${r.slug}`)
      allOk = false
    }
  }

  if (records.length === 5 && allOk) {
    console.log("Verification SUCCESSFUL! All 5 articles exist, are correctly stored, and contain NO internal <img> tags.")
  } else {
    console.error(`Verification FAILED! Found ${records.length}/5 records. allOk=${allOk}`)
    process.exit(1)
  }
}

main().catch((err) => {
  console.error("Error verifying blogs:", err)
  process.exit(1)
})
