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

  app.post("/api/summarize", async (req, res) => {
    try {
      const { messages, counselorId } = req.body as {
        messages: { role: string; content: string }[];
        counselorId?: string;
      };

      if (!messages || messages.length === 0) {
        return res.status(400).json({ error: "No messages to summarize" });
      }

      const counselor = COUNSELORS.find((c) => c.id === counselorId) ?? COUNSELORS[0];

      const transcript = messages
        .map((m) => `${m.role === "user" ? "User" : counselor.name}: ${m.content}`)
        .join("\n");

      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: [
          {
            role: "system",
            content: `You are a compassionate journaling assistant. Given a conversation transcript between a user and an AI emotional support companion, write a brief, empathetic journal-style summary.

Your response must be valid JSON with exactly two fields:
- "summary": 2-4 sentences capturing the main themes, emotions, and any progress or insights from the conversation. Write in third-person past tense (e.g. "The user shared..."). Be warm and non-judgmental.
- "mood": A single word or short phrase (2-3 words max) describing the user's primary emotional state during the conversation. Examples: "anxious", "hopeful", "overwhelmed", "sad", "reflective", "grateful", "tired but coping".

Respond with only the JSON object, no other text.`,
          },
          {
            role: "user",
            content: `Summarize this conversation:\n\n${transcript}`,
          },
        ],
        max_completion_tokens: 512,
      });

      const raw = completion.choices[0]?.message?.content ?? "{}";
      let parsed: { summary: string; mood: string };
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = { summary: raw, mood: "reflective" };
      }

      res.json(parsed);
    } catch (err) {
      console.error("Summarize error:", err);
      res.status(500).json({ error: "Could not generate summary" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
