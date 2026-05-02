import type { Express } from "express";
import { createServer, type Server } from "node:http";
import OpenAI from "openai";
import { z } from "zod";
import { COUNSELORS } from "../constants/counselors";

const OPENAI_API_KEY =
  process.env.OPENAI_API_KEY ?? process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
const OPENAI_BASE_URL =
  process.env.OPENAI_BASE_URL ?? process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

if (!OPENAI_API_KEY) {
  console.warn(
    "[MindBridge] OPENAI_API_KEY is not set. AI chat and summary features will return 503. " +
      "Add OPENAI_API_KEY to your environment (see .env.example)."
  );
}

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY ?? "missing",
  ...(OPENAI_BASE_URL ? { baseURL: OPENAI_BASE_URL } : {}),
});

const SAFETY_PREAMBLE = `
IMPORTANT SAFETY GUIDELINES:
- You are a supportive companion, NOT a therapist, counselor, or medical professional.
- Never diagnose any mental health condition.
- Never make medical claims or give medical advice.
- Never promise safety or guarantee outcomes.
- If you detect signs of crisis (self-harm, suicide, immediate danger), immediately encourage the user to contact emergency services (911), the 988 Suicide & Crisis Lifeline, or a trusted person.
- Always remind users that you are an AI and not a substitute for professional care.
`;

const COUNSELOR_IDS = COUNSELORS.map((c) => c.id) as [string, ...string[]];

const messageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().min(1).max(8000),
});

const journalEntrySchema = z.object({
  date: z.string().max(40),
  mood: z.string().max(120),
  counselorName: z.string().max(120),
  summary: z.string().max(2000),
});

const chatBodySchema = z.object({
  messages: z.array(messageSchema).min(1).max(60),
  counselorId: z.enum(COUNSELOR_IDS).optional(),
  language: z.enum(["en", "ko"]).optional(),
  journalContext: z.array(journalEntrySchema).max(20).optional(),
});

const summarizeBodySchema = z.object({
  messages: z.array(messageSchema).min(1).max(120),
  counselorId: z.enum(COUNSELOR_IDS).optional(),
  language: z.enum(["en", "ko"]).optional(),
});

interface JournalEntry {
  date: string;
  mood: string;
  counselorName: string;
  summary: string;
}

function buildJournalContext(entries: JournalEntry[], language: string): string {
  if (!entries || entries.length === 0) return "";
  const header = language === "ko"
    ? "최근 일지 요약 (과거 대화 맥락):\n아래는 사용자의 최근 대화 요약입니다. 이 내용을 참고하여 자연스러운 연속성을 유지하세요. 단, 사용자가 먼저 언급하기 전까지는 직접적으로 참조하지 마세요.\n"
    : "RECENT JOURNAL CONTEXT:\nThe following are summaries of the user's recent sessions. Use them to maintain continuity, but don't reference them explicitly unless the user brings them up.\n";
  const lines = entries
    .slice(0, 7)
    .map((e) => `[${e.date} · ${e.mood}] ${e.summary}`)
    .join("\n");
  return `\n\n${header}${lines}`;
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/chat", async (req, res) => {
    const parsed = chatBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid request",
        details: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      });
    }
    const { messages, counselorId, language, journalContext } = parsed.data;

    if (!OPENAI_API_KEY) {
      return res.status(503).json({
        error: "OPENAI_API_KEY is not configured on the server.",
      });
    }

    try {
      const counselor = COUNSELORS.find((c) => c.id === counselorId) ?? COUNSELORS[0];

      const languageInstruction = language === "ko"
        ? "\n\nIMPORTANT: Always respond in Korean (한국어). Use warm, natural Korean."
        : "";

      const journalSection = buildJournalContext(journalContext ?? [], language ?? "en");

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();

      const stream = await openai.chat.completions.create({
        model: OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content: counselor.systemPrompt + SAFETY_PREAMBLE + languageInstruction + journalSection,
          },
          ...messages.map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          })),
        ],
        stream: true,
        max_completion_tokens: 8192,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      res.write("data: [DONE]\n\n");
      res.end();
    } catch (err) {
      console.error("Chat error:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "AI service unavailable" });
      } else {
        res.write(`data: ${JSON.stringify({ error: "AI service error" })}\n\n`);
        res.end();
      }
    }
  });

  app.post("/api/summarize", async (req, res) => {
    const parsed = summarizeBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid request",
        details: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      });
    }
    const { messages, counselorId, language } = parsed.data;

    if (!OPENAI_API_KEY) {
      return res.status(503).json({
        error: "OPENAI_API_KEY is not configured on the server.",
      });
    }

    try {
      const counselor = COUNSELORS.find((c) => c.id === counselorId) ?? COUNSELORS[0];
      const isKorean = language === "ko";

      const transcript = messages
        .map((m) => `${m.role === "user" ? "User" : counselor.name}: ${m.content}`)
        .join("\n");

      const systemPrompt = isKorean
        ? `당신은 공감하는 일지 작성 도우미입니다. 사용자와 AI 감정 지원 동반자 사이의 대화 내용을 바탕으로 일지 형식의 요약을 작성하세요.

응답은 반드시 두 필드가 있는 유효한 JSON이어야 합니다:
- "summary": 대화의 주요 주제, 감정, 통찰을 담은 2-4문장의 한국어 요약. 3인칭 과거형으로 작성 (예: "사용자는...를 공유했습니다"). 따뜻하고 비판 없이 작성하세요.
- "mood": 대화 중 사용자의 주요 감정 상태를 나타내는 단어나 짧은 한국어 구절 (예: "불안함", "희망적", "지쳐있지만 버팀", "성찰적").

JSON 객체만 응답하고 다른 텍스트는 포함하지 마세요.`
        : `You are a compassionate journaling assistant. Given a conversation transcript between a user and an AI emotional support companion, write a brief, empathetic journal-style summary.

Your response must be valid JSON with exactly two fields:
- "summary": 2-4 sentences capturing the main themes, emotions, and any progress or insights from the conversation. Write in third-person past tense (e.g. "The user shared..."). Be warm and non-judgmental.
- "mood": A single word or short phrase (2-3 words max) describing the user's primary emotional state. Examples: "anxious", "hopeful", "overwhelmed", "sad", "reflective", "grateful", "tired but coping".

Respond with only the JSON object, no other text.`;

      const completion = await openai.chat.completions.create({
        model: OPENAI_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: isKorean ? `이 대화를 요약하세요:\n\n${transcript}` : `Summarize this conversation:\n\n${transcript}` },
        ],
        max_completion_tokens: 512,
      });

      const raw = completion.choices[0]?.message?.content ?? "{}";
      let result: { summary: string; mood: string };
      try {
        result = JSON.parse(raw);
      } catch {
        result = { summary: raw, mood: isKorean ? "성찰적" : "reflective" };
      }

      res.json(result);
    } catch (err) {
      console.error("Summarize error:", err);
      res.status(500).json({ error: "Could not generate summary" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
