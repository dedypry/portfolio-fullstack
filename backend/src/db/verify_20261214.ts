import { db } from "./index"
import { blogs } from "./schema"
import { inArray } from "drizzle-orm"

async function main() {
  const targetSlugs = [
    "context-language-models-progressive-context-disclosure-microservices-2026",
    "agentic-governance-gateways-mcp-control-plane-enterprise-security-2026",
    "konsolidasi-aaif-standardisasi-mcp-mitigasi-shadow-agentic-it-2026",
    "transisi-role-context-engineer-verification-discipline-architectural-judgment-2026",
    "prinsip-hifzh-al-mal-amanah-digital-autonomy-agen-keuangan-ai-2026",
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
    console.error("Verification FAILED!")
    process.exit(1)
  }
}

main().catch((err) => {
  console.error("Verification error:", err)
  process.exit(1)
})