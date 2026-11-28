import { Elysia } from "elysia";
import { authGuard } from "../../plugins/authGuard";
import { parseInput } from "../../utils/errors";
import { resolveLanguage } from "../../utils/translations";
import {
  educationSchema,
  experienceSchema,
  profileSchema,
  projectSchema,
  skillGroupSchema,
  skillSchema,
} from "./model";
import { PortfolioService } from "./service";

const publicPortfolioRoutes = new Elysia().get("/portfolio", ({ query }) => {
  const lang = resolveLanguage(query.lang);
  return PortfolioService.getPublicPortfolio(lang);
});

const adminPortfolioRoutes = new Elysia({ prefix: "/admin" })
  .use(authGuard)

  // Profile
  .get("/profile", async () => ({
    profile: await PortfolioService.getAdminProfile(),
  }))
  .put("/profile", async ({ body }) => {
    const input = parseInput(profileSchema, body);
    return { profile: await PortfolioService.upsertProfile(input) };
  })

  // Experiences
  .get("/experiences", async () => ({
    items: await PortfolioService.listExperiences(),
  }))
  .get("/experiences/:id", async ({ params }) => ({
    item: await PortfolioService.getExperience(params.id),
  }))
  .post("/experiences", async ({ body, set }) => {
    const input = parseInput(experienceSchema, body);
    const item = await PortfolioService.createExperience(input);
    set.status = 201;
    return { item };
  })
  .put("/experiences/:id", async ({ params, body }) => {
    const input = parseInput(experienceSchema, body);
    return { item: await PortfolioService.updateExperience(params.id, input) };
  })
  .delete("/experiences/:id", async ({ params }) => {
    await PortfolioService.deleteExperience(params.id);
    return { ok: true };
  })

  // Education
  .get("/education", async () => ({
    items: await PortfolioService.listEducation(),
  }))
  .get("/education/:id", async ({ params }) => ({
    item: await PortfolioService.getEducationById(params.id),
  }))
  .post("/education", async ({ body, set }) => {
    const input = parseInput(educationSchema, body);
    const item = await PortfolioService.createEducation(input);
    set.status = 201;
    return { item };
  })
  .put("/education/:id", async ({ params, body }) => {
    const input = parseInput(educationSchema, body);
    return { item: await PortfolioService.updateEducation(params.id, input) };
  })
  .delete("/education/:id", async ({ params }) => {
    await PortfolioService.deleteEducation(params.id);
    return { ok: true };
  })

  // Projects
  .get("/projects", async () => ({
    items: await PortfolioService.listProjects(),
  }))
  .get("/projects/:id", async ({ params }) => ({
    item: await PortfolioService.getProject(params.id),
  }))
  .post("/projects", async ({ body, set }) => {
    const input = parseInput(projectSchema, body);
    const item = await PortfolioService.createProject(input);
    set.status = 201;
    return { item };
  })
  .put("/projects/:id", async ({ params, body }) => {
    const input = parseInput(projectSchema, body);
    return { item: await PortfolioService.updateProject(params.id, input) };
  })
  .delete("/projects/:id", async ({ params }) => {
    await PortfolioService.deleteProject(params.id);
    return { ok: true };
  })

  // Skill Groups & Skills
  .get("/skills", async () => ({
    groups: await PortfolioService.listSkillGroups(),
  }))
  .get("/skill-groups/:id", async ({ params }) => ({
    group: await PortfolioService.getSkillGroup(params.id),
  }))
  .post("/skill-groups", async ({ body, set }) => {
    const input = parseInput(skillGroupSchema, body);
    const group = await PortfolioService.createSkillGroup(input);
    set.status = 201;
    return { group };
  })
  .put("/skill-groups/:id", async ({ params, body }) => {
    const input = parseInput(skillGroupSchema, body);
    return { group: await PortfolioService.updateSkillGroup(params.id, input) };
  })
  .delete("/skill-groups/:id", async ({ params }) => {
    await PortfolioService.deleteSkillGroup(params.id);
    return { ok: true };
  })
  .post("/skills", async ({ body, set }) => {
    const input = parseInput(skillSchema, body);
    const skill = await PortfolioService.createSkill(input);
    set.status = 201;
    return { skill };
  })
  .put("/skills/:id", async ({ params, body }) => {
    const input = parseInput(skillSchema, body);
    return { skill: await PortfolioService.updateSkill(params.id, input) };
  })
  .delete("/skills/:id", async ({ params }) => {
    await PortfolioService.deleteSkill(params.id);
    return { ok: true };
  });

export const portfolioModule = new Elysia()
  .use(publicPortfolioRoutes)
  .use(adminPortfolioRoutes);
