import { Elysia } from "elysia";
import { authGuard } from "../../plugins/authGuard";
import { parseInput } from "../../utils/errors";
import { aiAssistBodySchema } from "./model";
import { AiService } from "./service";

export const aiModule = new Elysia({ prefix: "/admin" })
  .use(authGuard)
  .post("/ai", async ({ body }) => {
    const input = parseInput(aiAssistBodySchema, body);
    const result = await AiService.assist(input);
    return { result };
  })
  .post("/ai/stream", ({ body }) => {
    const input = parseInput(aiAssistBodySchema, body);
    return AiService.streamAssist(input);
  });
