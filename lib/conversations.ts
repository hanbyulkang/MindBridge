import AsyncStorage from "@react-native-async-storage/async-storage";
import { generateId } from "@/constants/summaries";

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
}

export interface Conversation {
  id: string;
  counselorId: string;
  title: string;
  messages: ConversationMessage[];
  createdAt: number;
  updatedAt: number;
}

const KEY = "apc_conversations";
const MAX_CONVERSATIONS = 50;

let writeQueue: Promise<unknown> = Promise.resolve();
function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => undefined);
  return next;
}

export async function loadConversations(): Promise<Conversation[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages))
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  } catch {
    return [];
  }
}

export function deriveTitle(messages: ConversationMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  const text = (firstUser?.content ?? "").trim().replace(/\s+/g, " ");
  if (!text) return "";
  if (text.length <= 38) return text;
  return text.slice(0, 38) + "…";
}

export function newConversationId(): string {
  return generateId("conv");
}

export function upsertConversation(conv: Conversation): Promise<void> {
  return enqueueWrite(async () => {
    try {
      const list = await loadConversations();
      const filtered = list.filter((c) => c.id !== conv.id);
      filtered.unshift(conv);
      const trimmed = filtered.slice(0, MAX_CONVERSATIONS);
      await AsyncStorage.setItem(KEY, JSON.stringify(trimmed));
    } catch (err) {
      console.warn("upsertConversation failed", err);
      throw err;
    }
  });
}

export function deleteConversation(id: string): Promise<void> {
  return enqueueWrite(async () => {
    try {
      const list = await loadConversations();
      await AsyncStorage.setItem(KEY, JSON.stringify(list.filter((c) => c.id !== id)));
    } catch (err) {
      console.warn("deleteConversation failed", err);
      throw err;
    }
  });
}

export function clearAllConversations(): Promise<void> {
  return enqueueWrite(async () => {
    try {
      await AsyncStorage.removeItem(KEY);
    } catch (err) {
      console.warn("clearAllConversations failed", err);
      throw err;
    }
  });
}

export function previewLastMessage(conv: Conversation): string {
  const last = conv.messages[conv.messages.length - 1];
  if (!last) return "";
  const text = (last.content ?? "").trim().replace(/\s+/g, " ");
  if (text.length <= 80) return text;
  return text.slice(0, 80) + "…";
}

export function formatRelativeTime(ts: number, language: "en" | "ko"): string {
  const now = Date.now();
  const diff = Math.max(0, now - ts);
  const min = Math.floor(diff / 60000);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (language === "ko") {
    if (min < 1) return "방금 전";
    if (min < 60) return `${min}분 전`;
    if (hr < 24) return `${hr}시간 전`;
    if (day < 7) return `${day}일 전`;
    const d = new Date(ts);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  }
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  if (day < 7) return `${day}d ago`;
  const d = new Date(ts);
  return `${d.toLocaleString("en-US", { month: "short" })} ${d.getDate()}`;
}
