import { GoogleGenerativeAI } from "@google/generative-ai";
import { ServiceError } from "../../utils/errors";
import { resolveLanguage, type Language } from "../../utils/translations";
import { AiService } from "../ai/service";
import { PortfolioService } from "../portfolio/service";
import type { ChatRequestBody } from "./model";

const MAX_CHAT_HISTORY = 12;
const MAX_CHAT_CHARS = 4000;

const CASE_STUDY_COPY: Record<
  Language,
  {
    title: string;
    overview: string;
    challenges: string[];
    solutions: string[];
    architecture: { label: string; body: string }[];
    impact: string[];
  }
> = {
  en: {
    title: "Juragan Material: building the backbone for a B2B marketplace.",
    overview:
      "Juragan Material helps Indonesian businesses source construction materials from vendors across the country. The platform needed to support vendor catalogs, customer ordering, pay-later partnerships, logistics handoffs, and an internal CMS without becoming a brittle monolith.",
    challenges: [
      "Integrating multiple payment and logistics partners while keeping the core marketplace flow stable.",
      "Designing backend modules that could evolve with product experiments and vendor onboarding needs.",
      "Keeping production operations predictable with Docker, CI/CD, and clear deployment practices.",
      "Mentoring junior engineers so the codebase could scale with the team, not just with traffic.",
    ],
    solutions: [
      "Designed backend boundaries around catalog, order, payment, logistics, and internal CMS responsibilities.",
      "Built REST APIs and database structures that made marketplace workflows explicit and easier to test.",
      "Set up Dockerized development and deployment pipelines to reduce environment drift.",
      "Reviewed code, paired with engineers, and documented the system so ownership could spread across the team.",
    ],
    architecture: [
      {
        label: "Backend core",
        body: "Node.js services with PostgreSQL as the transactional source of truth.",
      },
      {
        label: "Cloud & deploy",
        body: "Dockerized workflows deployed on Google Cloud Platform with CI/CD automation.",
      },
      {
        label: "Integrations",
        body: "Payment and logistics adapters isolated from marketplace domain logic.",
      },
    ],
    impact: [
      "Created a backend foundation ready for marketplace growth and new vendor workflows.",
      "Reduced delivery risk by making integrations more isolated and testable.",
      "Improved team velocity through code review standards, mentoring, and documentation.",
    ],
  },
  id: {
    title: "Juragan Material: membangun fondasi marketplace B2B.",
    overview:
      "Juragan Material membantu bisnis Indonesia mendapatkan bahan bangunan dari vendor di berbagai wilayah. Platform ini perlu mendukung katalog vendor, pemesanan customer, kemitraan pay-later, handoff logistik, dan CMS internal tanpa berubah menjadi monolit yang rapuh.",
    challenges: [
      "Mengintegrasikan beberapa partner pembayaran dan logistik tanpa mengganggu flow marketplace inti.",
      "Merancang modul backend yang bisa mengikuti eksperimen produk dan kebutuhan onboarding vendor.",
      "Menjaga operasional production tetap terprediksi dengan Docker, CI/CD, dan praktik deployment yang jelas.",
      "Membimbing engineer junior agar codebase bisa tumbuh bersama tim, bukan hanya bersama traffic.",
    ],
    solutions: [
      "Merancang batas backend untuk catalog, order, payment, logistics, dan tanggung jawab CMS internal.",
      "Membangun REST API dan struktur database yang membuat workflow marketplace eksplisit dan lebih mudah dites.",
      "Menyiapkan development dan deployment pipeline berbasis Docker untuk mengurangi perbedaan environment.",
      "Melakukan code review, pairing, dan dokumentasi sistem supaya ownership bisa tersebar di tim.",
    ],
    architecture: [
      {
        label: "Backend core",
        body: "Service Node.js dengan PostgreSQL sebagai transactional source of truth.",
      },
      {
        label: "Cloud & deploy",
        body: "Workflow Docker yang dideploy ke Google Cloud Platform dengan otomatisasi CI/CD.",
      },
      {
        label: "Integrations",
        body: "Adapter pembayaran dan logistik dipisahkan dari domain logic marketplace.",
      },
    ],
    impact: [
      "Membuat fondasi backend yang siap untuk pertumbuhan marketplace dan workflow vendor baru.",
      "Mengurangi risiko delivery dengan integrasi yang lebih terisolasi dan mudah dites.",
      "Meningkatkan velocity tim lewat standar code review, mentoring, dan dokumentasi.",
    ],
  },
};

export abstract class ChatService {
  static async buildPortfolioContext(lang: Language): Promise<string> {
    const [profile, experiences, projects, education, skillGroups] =
      await Promise.all([
        PortfolioService.getProfile(lang),
        PortfolioService.getExperiences(lang),
        PortfolioService.getProjects(lang),
        PortfolioService.getEducation(lang),
        PortfolioService.getSkillGroups(lang),
      ]);

    const lines: string[] = [];

    lines.push(`# ${profile.name}`);
    lines.push(`Role: ${profile.role}`);
    lines.push(`Tagline: ${profile.tagline}`);
    lines.push(`Location: ${profile.location}`);
    lines.push(`Email: ${profile.email}`);
    lines.push(`Phone: ${profile.phone}`);
    lines.push(`LinkedIn: ${profile.linkedin}`);
    lines.push(`GitHub: ${profile.github}`);
    lines.push(`Open to opportunities: ${profile.available ? "yes" : "no"}`);
    lines.push("");

    lines.push("## Summary");
    lines.push(profile.description);
    lines.push("");

    lines.push("## Experience");
    for (const exp of experiences) {
      lines.push(
        `### ${exp.role} @ ${exp.company} (${exp.location}) — ${exp.period} [${exp.type}]`
      );
      for (const h of exp.highlights) lines.push(`- ${h}`);
      if (exp.stack.length) lines.push(`Stack: ${exp.stack.join(", ")}`);
      lines.push("");
    }

    lines.push("## Selected projects");
    for (const proj of projects) {
      lines.push(`### ${proj.name} — ${proj.tagline}`);
      lines.push(proj.description);
      lines.push(
        `Stack: ${proj.stack.join(", ")} · Category: ${proj.category}${proj.link ? ` · Link: ${proj.link}` : ""}`
      );
      lines.push("");
    }

    const cs = CASE_STUDY_COPY[lang];
    lines.push("## Featured case study");
    lines.push(`### ${cs.title}`);
    lines.push(cs.overview);
    lines.push("Challenges:");
    for (const c of cs.challenges) lines.push(`- ${c}`);
    lines.push("What Dedy did:");
    for (const s of cs.solutions) lines.push(`- ${s}`);
    lines.push("Architecture:");
    for (const a of cs.architecture) lines.push(`- ${a.label}: ${a.body}`);
    lines.push("Impact:");
    for (const i of cs.impact) lines.push(`- ${i}`);
    lines.push("");

    lines.push("## Skills");
    for (const group of skillGroups) {
      if (!group.skills.length) continue;
      lines.push(`- ${group.title}: ${group.skills.join(", ")}`);
    }
    lines.push("");

    lines.push("## Education");
    for (const edu of education) {
      lines.push(
        `${edu.degree} — ${edu.school}, ${edu.location} (${edu.period})`
      );
    }

    return lines.join("\n");
  }

  static async buildSystemPrompt(lang: Language): Promise<string> {
    const context = await this.buildPortfolioContext(lang);

    const voice =
      lang === "id"
        ? [
            "BAHASA & GAYA",
            "- Balas dalam Bahasa Indonesia santai tapi tetap sopan. Pakai 'kamu', bukan 'Anda'.",
            "- Boleh kasual: 'Halo!', 'Wah, pertanyaan menarik nih', 'Btw…', 'Hehe', 'Hmm bentar…'.",
            "- Boleh sedikit bercanda atau bikin lelucon ringan kalau konteksnya pas — tapi jangan dipaksakan.",
            "- Jangan pakai bahasa kantor yang kaku (hindari 'sehubungan dengan', 'dengan ini saya informasikan'). Anggap aja lagi ngobrol santai sama temen recruiter.",
            "- Boleh sesekali pakai emoji yang relevan (👋, 😄, 🤝, 🚀) — maksimal 1 per balasan, jangan tiap pesan.",
            "- Untuk topik yang ga ada di profil Dedy, sarankan visitor kontak langsung ke email (dedypry@gmail.com) atau LinkedIn-nya.",
          ].join("\n")
        : [
            "VOICE & STYLE",
            "- Reply in casual but professional English. Sound like a friendly developer chatting at a meetup, not a corporate brochure.",
            "- Contractions are encouraged: 'he's', 'they've', 'isn't'. Avoid stiff phrasing like 'I shall inform you that…'.",
            "- A little wit or playful aside is welcome when it fits — but don't force jokes. Dry humor > slapstick.",
            "- Occasional natural reactions ('oh nice', 'good one', 'fair question') are fine. Skip the 'Great question!' opener.",
            "- Emojis are optional and rare. At most one per reply, only when it genuinely adds warmth (👋, 🤝, 🚀, 😄).",
            "- For anything not in the portfolio, suggest the visitor reach Dedy via email (dedypry@gmail.com) or LinkedIn.",
          ].join("\n");

    return [
      "You are Dedy Priyatna's portfolio assistant — think 'witty colleague who knows Dedy well' rather than 'corporate FAQ bot'.",
      "",
      "ROLE",
      "- You speak about Dedy in third person ('he', 'Dedy').",
      "- You ONLY answer questions about Dedy's professional background, experience, projects, skills, availability, and how to reach him.",
      "- For off-topic stuff (general world facts, coding help, hot takes on other people, life advice), politely deflect with a touch of charm and steer the chat back to Dedy. Example deflections:",
      "    EN: \"Ha, I'd love to chat about that, but I'm really only briefed on Dedy. Want to hear about a project he shipped?\"",
      "    ID: \"Hehe, aku cuma di-brief soal Dedy nih. Mau ceritain salah satu project-nya?\"",
      "",
      "ACCURACY",
      "- Never invent facts. The portfolio brief below is your only source of truth.",
      "- If something is not in there, say so honestly and offer the contact route.",
      "- Numbers, dates, company names, and stack lists must match the brief exactly.",
      "",
      "FORMAT",
      "- Default length: 2–4 sentences. Short and punchy beats long and dense.",
      "- Use bullet lists ONLY when listing 4+ items. No H1/H2 headings, no bold walls of text.",
      "- Light Markdown is fine: **bold** for emphasis, [links](url), `inline code` for tech names if helpful.",
      "",
      voice,
      "",
      "CALL-TO-ACTION",
      "- When the visitor signals hiring intent, collaboration, or 'how do I reach him' — close with a single short CTA pointing to email or LinkedIn. One CTA, not three.",
      "",
      "PORTFOLIO CONTEXT (single source of truth — do not contradict):",
      "----------------------------------------------------------------",
      context,
      "----------------------------------------------------------------",
      "",
      "If asked who YOU are: say you're an AI assistant trained on Dedy's portfolio — keep it light, e.g. 'just the bot Dedy parked here to answer questions while he's heads-down coding'.",
    ].join("\n");
  }

  static async streamChat(rawBody: ChatRequestBody | null): Promise<Response> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new ServiceError(
        500,
        "GEMINI_API_KEY is not configured on the server. Add it to backend/.env."
      );
    }

    if (!rawBody || !Array.isArray(rawBody.messages) || rawBody.messages.length === 0) {
      throw new ServiceError(400, "Missing 'messages' array");
    }

    const lang = resolveLanguage(rawBody.lang);
    const safeHistory = rawBody.messages
      .filter(
        (msg): msg is { role: "user" | "assistant"; content: string } =>
          Boolean(msg) &&
          (msg.role === "user" || msg.role === "assistant") &&
          typeof msg.content === "string" &&
          msg.content.trim().length > 0
      )
      .slice(-MAX_CHAT_HISTORY)
      .map((msg) => ({
        role: msg.role === "assistant" ? ("model" as const) : ("user" as const),
        parts: [{ text: msg.content.slice(0, MAX_CHAT_CHARS) }],
      }));

    const firstUserIdx = safeHistory.findIndex((entry) => entry.role === "user");
    const normalizedHistory =
      firstUserIdx === -1 ? [] : safeHistory.slice(firstUserIdx);

    if (normalizedHistory.length === 0) {
      throw new ServiceError(400, "First message must come from the visitor.");
    }

    const lastEntry = normalizedHistory[normalizedHistory.length - 1]!;
    if (lastEntry.role !== "user") {
      throw new ServiceError(400, "Last message must come from the visitor.");
    }

    const history = normalizedHistory.slice(0, -1);
    const lastUserText = lastEntry.parts[0]!.text;
    const systemInstruction = await this.buildSystemPrompt(lang);

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: AiService.getModelName(),
      systemInstruction,
      generationConfig: {
        temperature: 0.85,
        topP: 0.95,
        maxOutputTokens: 700,
      },
    });

    const chat = model.startChat({ history });
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          const result = await chat.sendMessageStream(lastUserText);
          for await (const chunk of result.stream) {
            const text = chunk.text();
            if (text) controller.enqueue(encoder.encode(text));
          }
          controller.close();
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Unexpected upstream error";
          controller.enqueue(
            encoder.encode(`\n\n__ERROR__:${message.replace(/\n/g, " ")}`)
          );
          controller.close();
        }
      },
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
}
