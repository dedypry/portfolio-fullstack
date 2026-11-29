import { ServiceError } from "./errors";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

/** Default model chain (first = preferred). Override with comma-separated OPENAI_MODEL. */
export const DEFAULT_OPENAI_MODELS = [
  "cx/gpt-6-luna",
  "wz/gpt-oss-20b",
  "wz/kimi-k2.7",
  "wz/weizerouter-v2",
] as const;

export function getOpenAiModels(): string[] {
  const fromEnv = process.env.OPENAI_MODEL?.trim();
  if (fromEnv) {
    const parsed = fromEnv
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);
    if (parsed.length > 0) return parsed;
  }
  return [...DEFAULT_OPENAI_MODELS];
}

export function getOpenAiConfig() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const baseUrl = (
    process.env.OPENAI_URL || "https://weizerouter.com/v1"
  ).replace(/\/$/, "");
  const models = getOpenAiModels();
  return { apiKey, baseUrl, models, model: models[0] ?? "wz/weizerouter-v2" };
}

export function isOpenAiConfigured(): boolean {
  return Boolean(getOpenAiConfig().apiKey);
}

export function assertOpenAiConfigured(): {
  apiKey: string;
  baseUrl: string;
  models: string[];
  model: string;
} {
  const cfg = getOpenAiConfig();
  if (!cfg.apiKey) {
    throw new ServiceError(
      500,
      "OPENAI_API_KEY is not configured. Add OPENAI_API_KEY, OPENAI_MODEL, and OPENAI_URL to backend/.env."
    );
  }
  if (cfg.models.length === 0) {
    throw new ServiceError(500, "No OPENAI_MODEL configured.");
  }
  return {
    apiKey: cfg.apiKey,
    baseUrl: cfg.baseUrl,
    models: cfg.models,
    model: cfg.model,
  };
}

type CompletionResponse = {
  choices?: Array<{ message?: { content?: string | null } }>;
  error?: { message?: string };
};

function logModelFallback(from: string, to: string, reason: string) {
  if (process.env.NODE_ENV === "production") return;
  console.warn(`[openai] model ${from} failed (${reason}); trying ${to}`);
}

async function fetchCompletion(
  args: {
    apiKey: string;
    baseUrl: string;
    model: string;
    messages: ChatMessage[];
    temperature: number;
    max_tokens: number;
    stream: boolean;
  }
): Promise<Response> {
  return fetch(`${args.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${args.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: args.model,
      messages: args.messages,
      max_tokens: args.max_tokens,
      temperature: args.temperature,
      stream: args.stream,
    }),
  });
}

async function pumpPlainSseStream(
  body: ReadableStream<Uint8Array>,
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;

      try {
        const json = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
          error?: { message?: string };
        };
        if (json.error?.message) {
          throw new Error(json.error.message);
        }
        const piece = json.choices?.[0]?.delta?.content;
        if (piece) controller.enqueue(encoder.encode(piece));
      } catch (err) {
        if (err instanceof SyntaxError) continue;
        throw err;
      }
    }
  }
}

export async function chatCompletionText(opts: {
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
}): Promise<string> {
  const { apiKey, baseUrl, models } = assertOpenAiConfigured();
  const temperature = opts.temperature ?? 0.4;
  const max_tokens = opts.max_tokens ?? 600;

  let lastError = "No models configured.";

  for (let i = 0; i < models.length; i++) {
    const model = models[i]!;
    const next = models[i + 1];

    try {
      const res = await fetchCompletion({
        apiKey,
        baseUrl,
        model,
        messages: opts.messages,
        temperature,
        max_tokens,
        stream: false,
      });

      const raw = await res.text();
      if (!res.ok) {
        lastError = `model ${model} HTTP ${res.status}: ${raw.slice(0, 200)}`;
        if (next) {
          logModelFallback(model, next, lastError);
          continue;
        }
        throw new ServiceError(502, `AI upstream error: ${lastError}`);
      }

      let data: CompletionResponse;
      try {
        data = JSON.parse(raw) as CompletionResponse;
      } catch {
        lastError = `model ${model}: invalid JSON`;
        if (next) {
          logModelFallback(model, next, lastError);
          continue;
        }
        throw new ServiceError(502, "AI upstream returned invalid JSON.");
      }

      if (data.error?.message) {
        lastError = `model ${model}: ${data.error.message}`;
        if (next) {
          logModelFallback(model, next, lastError);
          continue;
        }
        throw new ServiceError(502, `AI error: ${data.error.message}`);
      }

      const text = (data.choices?.[0]?.message?.content ?? "").trim();
      if (!text) {
        lastError = `model ${model}: empty response`;
        if (next) {
          logModelFallback(model, next, lastError);
          continue;
        }
        throw new ServiceError(502, lastError);
      }

      return text;
    } catch (err) {
      if (err instanceof ServiceError) throw err;
      lastError =
        err instanceof Error ? err.message : "Unexpected upstream error";
      if (next) {
        logModelFallback(model, next, lastError);
        continue;
      }
      throw new ServiceError(502, `All models failed. Last: ${lastError}`);
    }
  }

  throw new ServiceError(502, `All models failed. Last: ${lastError}`);
}

/** Plain-text token stream (for portfolio chat widget & admin AI assist). */
export function chatCompletionPlainStream(opts: {
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
}): ReadableStream<Uint8Array> {
  const { apiKey, baseUrl, models } = assertOpenAiConfigured();
  const encoder = new TextEncoder();
  const temperature = opts.temperature ?? 0.85;
  const max_tokens = opts.max_tokens ?? 700;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let lastError = "No models configured.";

      for (let i = 0; i < models.length; i++) {
        const model = models[i]!;
        const next = models[i + 1];

        try {
          const res = await fetchCompletion({
            apiKey,
            baseUrl,
            model,
            messages: opts.messages,
            temperature,
            max_tokens,
            stream: true,
          });

          if (!res.ok || !res.body) {
            const errText = await res.text().catch(() => "");
            lastError = `model ${model} HTTP ${res.status}: ${errText.slice(0, 200) || "no body"}`;
            if (next) {
              logModelFallback(model, next, lastError);
              continue;
            }
            throw new Error(lastError);
          }

          await pumpPlainSseStream(res.body, controller, encoder);
          controller.close();
          return;
        } catch (err) {
          lastError =
            err instanceof Error ? err.message : "Unexpected upstream error";
          if (next) {
            logModelFallback(model, next, lastError);
            continue;
          }
          controller.enqueue(
            encoder.encode(`\n\n__ERROR__:${lastError.replace(/\n/g, " ")}`)
          );
          controller.close();
          return;
        }
      }

      controller.enqueue(
        encoder.encode(`\n\n__ERROR__:${lastError.replace(/\n/g, " ")}`)
      );
      controller.close();
    },
  });
}