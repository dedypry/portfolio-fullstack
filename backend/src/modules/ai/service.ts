import { ServiceError } from "../../utils/errors";
import {
  chatCompletionPlainStream,
  chatCompletionText,
  getOpenAiConfig,
} from "../../utils/openaiCompat";
import type { Language } from "../../utils/translations";
import type { AiAssistInput, FieldType, ModerationVerdict } from "./model";

const LANG_LABEL: Record<Language, string> = {
  en: "English",
  id: "Bahasa Indonesia",
};

const FIELD_GUIDE: Record<FieldType, string> = {
  "project.name": "A short product/project name. 2–5 words. No punctuation.",
  "project.tagline":
    "A one-line tagline (max ~80 chars). Punchy, descriptive, no marketing fluff.",
  "project.description":
    "2–3 sentences describing what the project is, who it's for, and what makes it interesting. No bullet points.",
  "blog.title": "A blog post title. Concise, specific, max ~70 chars.",
  "blog.excerpt":
    "Exactly 1–2 complete sentences summarizing the post. Under 180 characters total. Write the sentences only.",
  "blog.content":
    "A blog post body in clean HTML. Use <h2>/<h3>, <p>, <ul>, <li>, <code>. No <script>.",
  "experience.role":
    "Job title (e.g. 'Lead E-commerce Engineer'). Title-case, no marketing fluff.",
  "experience.highlight":
    "One bullet point describing an accomplishment. Past tense, action verb first, ~15–25 words.",
  "education.degree":
    "Formal degree name (e.g. \"Bachelor's Degree, Computer Science\").",
  "education.description":
    "1–2 sentences. Optional notes on the program or thesis.",
  "profile.role":
    "Concise role headline shown beside the name (e.g. 'Engineering Lead · Full-Stack Architect'). Use ' · ' to separate two facets. No trailing period.",
  "profile.headlineLine":
    "The opening of a hero headline. ~3-6 words, verb-led, ends WITHOUT punctuation so a separate highlight phrase completes it. Example: 'I build software'.",
  "profile.headlineHighlight":
    "The closing 1-3 words of the hero headline. Punchy, completes the opening line. Lowercase unless it's a proper noun. Example: 'that ships.'",
  "profile.tagline":
    "1–2 sentences (max ~200 chars) explaining what kind of work the person does. First-person, present tense.",
  "profile.description":
    "A short paragraph (3–5 sentences) introducing the engineer's philosophy and approach. First-person.",
  freeform: "Maintain the original intent. Improve clarity and grammar.",
};

const MODERATION_PROMPT = (text: string, lang: Language) =>
  [
    "You are a comment moderation classifier for a blog.",
    "Classify the comment below according to whether it should be auto-published.",
    "",
    "REJECT (set approved=false, recommendation='REJECT') if it contains:",
    "- Profanity, slurs, hateful language, or insults",
    "- Personal attacks, harassment, or threats",
    "- Sexual or violent content",
    "- Discriminatory remarks (race, religion, gender, sexuality, etc.)",
    "",
    "MARK AS SPAM (recommendation='SPAM') if it's:",
    "- Pure advertising / unrelated promotion",
    "- Many links + no substance",
    "- Random gibberish / keyboard-mashing",
    "",
    "APPROVE (recommendation='APPROVE') if the comment is normal — questions,",
    "thoughts, light disagreement, or even mild criticism are fine. Be liberal:",
    "only reject when there's a real problem.",
    "",
    `The comment is in ${lang === "id" ? "Bahasa Indonesia" : "English"}.`,
    "",
    "Return ONLY a single JSON object on one line, no prose, no fences:",
    `{"approved":boolean,"recommendation":"APPROVE"|"REJECT"|"SPAM","severity":"low"|"high","reason":"<10 words>"}`,
    "",
    "Comment:",
    text,
  ].join("\n");

const REPLY_PROMPT = (
  blog: {
    title: string;
    excerpt: string;
    contentPlain: string;
    authorName: string;
  },
  comment: { authorName: string; body: string },
  lang: Language
) =>
  [
    `You are ${blog.authorName}'s AI assistant, replying as a friendly stand-in while ${blog.authorName} is away.`,
    "Your job: write a short, warm reply to a visitor's comment based on the blog post they read.",
    "",
    "VOICE",
    lang === "id"
      ? "- Bahasa Indonesia santai tapi sopan. Pakai 'kamu' (bukan 'Anda'). Boleh sedikit humor ringan."
      : "- Casual but professional English. Contractions are fine. A touch of warmth, no corporate-speak.",
    "- Sound human, not like a chatbot reciting bullet points.",
    "- Acknowledge the visitor's point first, then add a thought of your own.",
    "- 1–3 short sentences. Never longer than 80 words.",
    "- Don't open with 'Great question!' or 'Thanks for your comment!' — boring.",
    "- Don't sign off with the author's name.",
    "",
    "RULES",
    "- Stay grounded in the blog content below — don't invent facts the post doesn't support.",
    "- If the comment is just a hello / emoji / thanks, give a quick warm reply (1 sentence).",
    "- If the visitor asks a question the blog doesn't answer, say you're not sure and suggest they reach out to the author directly.",
    "- Plain text only — NO Markdown, NO HTML, NO code fences, NO @mentions.",
    "- DISCLOSE you're the AI assistant if it's natural, but don't lead with it.",
    "",
    "BLOG POST",
    `Title: ${blog.title}`,
    `Excerpt: ${blog.excerpt}`,
    "Body excerpt:",
    blog.contentPlain,
    "",
    `Visitor (${comment.authorName}):`,
    comment.body,
    "",
    "Reply:",
  ].join("\n");

const OUTPUT_RULES =
  "Never output character counts, labels, alternatives, or reasoning. Never write phrases like 'Let's check', 'variant', or 'Output:'. Deliver only the final field text.";

/** Strip model meta-commentary that leaks into short fields. */
function sanitizeAiOutput(text: string, fieldType: FieldType): string {
  let out = text
    .replace(/^```(?:html|md|markdown|text)?\n?/i, "")
    .replace(/\n?```$/i, "")
    .trim();

  const isLongForm = fieldType === "blog.content";

  if (!isLongForm) {
    const metaLine =
      /^(let'?s\b|here'?s\b|note:|output:|variant|try\b|option\b|\d+\s*chars?\.?$|character count)/i;
    const kept = out
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !metaLine.test(line));

    if (kept.length > 0) {
      out = kept.join(" ").replace(/\s+/g, " ").trim();
    }

    const quoted = out.match(/[“"]([^”"]{12,})[”"]/);
    if (quoted?.[1] && out.length < quoted[1].length + 40) {
      out = quoted[1].trim();
    }
  }

  out = out.replace(/^["'`]+|["'`]+$/g, "").trim();
  if (!isLongForm) {
    out = out.replace(/\s+/g, " ");
  }
  return out;
}

export abstract class AiService {
  static getModelName(): string {
    return getOpenAiConfig().model;
  }

  private static maxTokensForField(fieldType: FieldType): number {
    return fieldType === "blog.content" ? 4000 : 700;
  }

  private static buildAssistRequest(input: AiAssistInput): {
    prompt: string;
    temperature: number;
    max_tokens: number;
    fieldType: FieldType;
  } {
    switch (input.action) {
      case "improve":
        return {
          fieldType: input.fieldType,
          temperature: 0.4,
          max_tokens: this.maxTokensForField(input.fieldType),
          prompt: [
            "You are a senior copy editor for a software engineer's portfolio.",
            `Improve the following ${input.fieldType} written in ${LANG_LABEL[input.lang]}.`,
            "Constraints:",
            `- ${FIELD_GUIDE[input.fieldType]}`,
            "- Keep the original meaning and any specific facts unchanged.",
            "- Match the existing tone (confident, professional, no hype).",
            "- Output ONLY the improved text. No preface, no quotes, no markdown fences, no explanation.",
            `- ${OUTPUT_RULES}`,
            "",
            "Original:",
            input.text,
          ].join("\n"),
        };
      case "generate": {
        const ctxLines = Object.entries(input.context ?? {})
          .filter(([, v]) => v && (Array.isArray(v) ? v.length : true))
          .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
          .join("\n");
        return {
          fieldType: input.fieldType,
          temperature: 0.5,
          max_tokens: this.maxTokensForField(input.fieldType),
          prompt: [
            "You are a senior copywriter for a software engineer's portfolio.",
            `Write the ${input.fieldType} field in ${LANG_LABEL[input.lang]} based on the context below.`,
            "Constraints:",
            `- ${FIELD_GUIDE[input.fieldType]}`,
            '- Be specific. Avoid generic marketing language ("revolutionary", "cutting-edge").',
            "- Output ONLY the generated text. No preface, no quotes, no markdown fences.",
            `- ${OUTPUT_RULES}`,
            "",
            "Context:",
            ctxLines || "(none)",
          ].join("\n"),
        };
      }
      case "translate":
        return {
          fieldType: input.fieldType,
          temperature: 0.25,
          max_tokens: this.maxTokensForField(input.fieldType),
          prompt: [
            "You are a professional translator working on a software engineer's portfolio website.",
            `Translate the following ${input.fieldType} from ${LANG_LABEL[input.fromLang]} to ${LANG_LABEL[input.toLang]}.`,
            "Constraints:",
            `- ${FIELD_GUIDE[input.fieldType]}`,
            '- Preserve technical terms ("backend", "API", framework names) — do not over-translate.',
            "- Match the original tone and length.",
            "- Output ONLY the translation. No preface, no notes, no markdown fences, no quotes.",
            `- ${OUTPUT_RULES}`,
            "",
            `Source (${LANG_LABEL[input.fromLang]}):`,
            input.text,
          ].join("\n"),
        };
    }
  }

  private static async callLlm(
    prompt: string,
    opts: { temperature?: number; maxOutputTokens?: number } = {}
  ): Promise<string> {
    const text = await chatCompletionText({
      messages: [{ role: "user", content: prompt }],
      temperature: opts.temperature ?? 0.4,
      max_tokens: opts.maxOutputTokens ?? 600,
    });

    return text
      .replace(/^```(?:html|md|markdown|text)?\n?/i, "")
      .replace(/\n?```$/i, "")
      .replace(/^["'`](.*)["'`]$/s, "$1")
      .trim();
  }

  static streamAssist(input: AiAssistInput): Response {
    if (input.action === "translate" && input.fromLang === input.toLang) {
      throw new ServiceError(400, "Source and target language are the same.");
    }

    const { prompt, temperature, max_tokens } = this.buildAssistRequest(input);
    const stream = chatCompletionPlainStream({
      messages: [{ role: "user", content: prompt }],
      temperature,
      max_tokens,
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  }

  static async assist(input: AiAssistInput): Promise<string> {
    if (input.action === "translate" && input.fromLang === input.toLang) {
      return input.text;
    }

    const { prompt, temperature, max_tokens, fieldType } =
      this.buildAssistRequest(input);
    const raw = await this.callLlm(prompt, {
      temperature,
      maxOutputTokens: max_tokens,
    });
    const result = sanitizeAiOutput(raw, fieldType);

    if (!result.trim()) {
      throw new ServiceError(502, "AI returned an empty response. Try again.");
    }
    return result;
  }

  static async moderateComment(
    text: string,
    lang: Language
  ): Promise<ModerationVerdict> {
    try {
      const raw = await chatCompletionText({
        messages: [{ role: "user", content: MODERATION_PROMPT(text, lang) }],
        temperature: 0.1,
        max_tokens: 200,
      });
      const cleaned = raw
        .replace(/^```(?:json)?\n?/i, "")
        .replace(/\n?```$/i, "")
        .trim();
      const parsed = JSON.parse(cleaned) as Partial<ModerationVerdict>;

      const recommendation =
        parsed.recommendation === "REJECT" || parsed.recommendation === "SPAM"
          ? parsed.recommendation
          : "APPROVE";

      return {
        approved: recommendation === "APPROVE",
        severity:
          parsed.severity === "high" || parsed.severity === "low"
            ? parsed.severity
            : undefined,
        reason: typeof parsed.reason === "string" ? parsed.reason : undefined,
        recommendation,
      };
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[ai.moderateComment] failed, falling back:", err);
      }
      return {
        approved: false,
        recommendation: "REJECT",
        reason: "Classifier unavailable; awaiting manual review.",
      };
    }
  }

  static htmlToPlainExcerpt(html: string, max = 1500): string {
    const stripped = html
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
    return stripped.length <= max ? stripped : stripped.slice(0, max) + "…";
  }

  static async generateBlogReply(args: {
    blog: {
      title: string;
      excerpt: string;
      contentPlain: string;
      authorName: string;
    };
    comment: { authorName: string; body: string };
    lang: Language;
  }): Promise<string | null> {
    try {
      const text = await chatCompletionText({
        messages: [
          {
            role: "user",
            content: REPLY_PROMPT(args.blog, args.comment, args.lang),
          },
        ],
        temperature: 0.75,
        max_tokens: 300,
      });
      const clean = text
        .replace(/^```(?:text|md|markdown)?\n?/i, "")
        .replace(/\n?```$/i, "")
        .replace(/^["'`]+|["'`]+$/g, "")
        .trim();

      return clean.length > 0 ? clean : null;
    } catch (err) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[ai.generateBlogReply] failed:", err);
      }
      return null;
    }
  }

  static detectLanguage(text: string): Language {
    const idHits =
      /\b(yang|dan|saya|aku|kamu|dia|itu|ini|tidak|nggak|gak|ya|sih|dong|deh|banget|bgt|gimana|kenapa|udah|sudah|bisa|kalau|kalo|terima\s*kasih|makasih|halo|hai)\b/i.test(
        text
      );
    return idHits ? "id" : "en";
  }
}
