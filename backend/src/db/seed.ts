import path from "node:path";
import { config as loadEnv } from "dotenv";
import { and, eq } from "drizzle-orm";

loadEnv({ path: path.resolve(import.meta.dir, "../../.env") });

import {
  SEED_EDUCATIONS,
  SEED_EXPERIENCES,
  SEED_PROFILE,
  SEED_PROJECTS,
  SEED_SAMPLE_BLOG,
  SEED_SKILL_GROUPS,
} from "./seedData";
import { db, pool } from "./index";
import {
  blogs,
  educations,
  experiences,
  profiles,
  projects,
  skillGroups,
  skills,
  users,
} from "./schema";

async function seedAdminUser() {
  const email = (process.env.ADMIN_EMAIL ?? "admin@dedypry.site").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "changeme123";
  const name = process.env.ADMIN_NAME ?? "Dedy Priyatna";

  const passwordHash = await Bun.password.hash(password, {
    algorithm: "bcrypt",
    cost: 12,
  });

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (existing) {
    const [updated] = await db
      .update(users)
      .set({ name })
      .where(eq(users.id, existing.id))
      .returning();
    console.log(`✓ Admin user ready: ${updated!.email}`);
    return updated!;
  }

  const [created] = await db
    .insert(users)
    .values({
      email,
      name,
      passwordHash,
      role: "ADMIN",
    })
    .returning();

  console.log(`✓ Admin user created: ${created!.email}`);
  return created!;
}

async function seedProfile() {
  const existing = await db.query.profiles.findFirst();
  if (existing) {
    await db
      .update(profiles)
      .set(SEED_PROFILE)
      .where(eq(profiles.id, existing.id));
    console.log("✓ Profile updated.");
  } else {
    await db.insert(profiles).values(SEED_PROFILE);
    console.log("✓ Profile created.");
  }
}

async function seedExperiences() {
  for (const item of SEED_EXPERIENCES) {
    const existing = await db.query.experiences.findFirst({
      where: and(
        eq(experiences.company, item.company),
        eq(experiences.period, item.period)
      ),
    });

    const payload = {
      company: item.company,
      location: item.location,
      period: item.period,
      type: item.type,
      stack: item.stack,
      order: item.order,
      translations: item.translations,
    };

    if (existing) {
      await db
        .update(experiences)
        .set(payload)
        .where(eq(experiences.id, existing.id));
    } else {
      await db.insert(experiences).values(payload);
    }
  }
  console.log(`✓ Seeded ${SEED_EXPERIENCES.length} experiences.`);
}

async function seedProjects() {
  const existingRows = await db.select().from(projects);
  for (const item of SEED_PROJECTS) {
    const existing = existingRows.find(
      (row) => row.translations.en?.name === item.translations.en.name
    );

    if (existing) {
      await db.update(projects).set(item).where(eq(projects.id, existing.id));
    } else {
      await db.insert(projects).values(item);
    }
  }
  console.log(`✓ Seeded ${SEED_PROJECTS.length} projects.`);
}

async function seedEducation() {
  for (const item of SEED_EDUCATIONS) {
    const existing = await db.query.educations.findFirst({
      where: and(
        eq(educations.school, item.school),
        eq(educations.period, item.period)
      ),
    });

    if (existing) {
      await db
        .update(educations)
        .set(item)
        .where(eq(educations.id, existing.id));
    } else {
      await db.insert(educations).values(item);
    }
  }
  console.log("✓ Seeded education.");
}

async function seedSkills() {
  for (const groupItem of SEED_SKILL_GROUPS) {
    const existing = await db.query.skillGroups.findFirst({
      where: eq(skillGroups.key, groupItem.key),
    });

    let groupId: string;
    if (existing) {
      await db
        .update(skillGroups)
        .set({
          order: groupItem.order,
          translations: groupItem.translations,
        })
        .where(eq(skillGroups.id, existing.id));
      groupId = existing.id;
    } else {
      const [created] = await db
        .insert(skillGroups)
        .values({
          key: groupItem.key,
          order: groupItem.order,
          translations: groupItem.translations,
        })
        .returning();
      groupId = created!.id;
    }

    await db.delete(skills).where(eq(skills.groupId, groupId));
    if (groupItem.skills.length > 0) {
      await db.insert(skills).values(
        groupItem.skills.map((name, idx) => ({
          name,
          order: idx,
          groupId,
        }))
      );
    }
  }
  console.log(`✓ Seeded ${SEED_SKILL_GROUPS.length} skill groups.`);
}

async function seedSampleBlog(authorId: string) {
  const existing = await db.query.blogs.findFirst({
    where: eq(blogs.slug, SEED_SAMPLE_BLOG.slug),
  });
  if (existing) {
    console.log(`✓ Sample blog already exists: /${SEED_SAMPLE_BLOG.slug}`);
    return;
  }

  await db.insert(blogs).values({
    slug: SEED_SAMPLE_BLOG.slug,
    status: "PUBLISHED",
    publishedAt: new Date(),
    tags: SEED_SAMPLE_BLOG.tags,
    readingTime: SEED_SAMPLE_BLOG.readingTime,
    authorId,
    translations: SEED_SAMPLE_BLOG.translations,
  });
  console.log(`✓ Seeded sample blog post: /${SEED_SAMPLE_BLOG.slug}`);
}

async function main() {
  console.log("\n🌱 Seeding PostgreSQL database via Drizzle...\n");
  const admin = await seedAdminUser();
  await seedProfile();
  await seedExperiences();
  await seedProjects();
  await seedEducation();
  await seedSkills();
  await seedSampleBlog(admin.id);
  console.log("\n✅ Seed complete.\n");
}

main()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
