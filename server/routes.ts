import type { Express } from "express";
import { createServer, type Server } from "node:http";
import OpenAI from "openai";
import { COUNSELORS } from "../constants/counselors";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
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

export async function registerRoutes(app: Express): Promise<Server> {
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, counselorId } = req.body as {
        messages: { role: string; content: string }[];
        counselorId?: string;
      };

      const counselor = COUNSELORS.find((c) => c.id === counselorId) ?? COUNSELORS[0];

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();

      const stream = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          { role: "system", content: counselor.systemPrompt + SAFETY_PREAMBLE },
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

  const httpServer = createServer(app);
  return httpServer;
}
