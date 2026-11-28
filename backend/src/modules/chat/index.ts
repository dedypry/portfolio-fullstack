import { Elysia } from "elysia";
import type { ChatRequestBody } from "./model";
import { ChatService } from "./service";

export const chatModule = new Elysia().post("/chat", ({ body }) => {
  return ChatService.streamChat((body ?? null) as ChatRequestBody | null);
});
