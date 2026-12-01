
import { db } from "./index";
import { blogs } from "./schema";
import { eq } from "drizzle-orm";
async function check() {
  const res = await db.query.blogs.findFirst({
    where: eq(blogs.slug, "arsitektur-high-throughput-microservices-bun-kafka-2026")
  });
  console.log("Found blog:", res ? { id: res.id, slug: res.slug, status: res.status, title: res.translations?.id?.title } : "NULL");
}
check().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
