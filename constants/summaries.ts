import AsyncStorage from "@react-native-async-storage/async-storage";

export interface ChatSummary {
  id: string;
  date: string;
  timestamp: number;
  counselorId: string;
  counselorName: string;
  summary: string;
  mood: string;
  messageCount: number;
}

const SUMMARIES_KEY = "apc_summaries";

let writeQueue: Promise<unknown> = Promise.resolve();
function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => undefined);
  return next;
}

export async function loadSummaries(): Promise<ChatSummary[]> {
  try {
    const raw = await AsyncStorage.getItem(SUMMARIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSummary(entry: ChatSummary): Promise<void> {
  return enqueueWrite(async () => {
    try {
      const list = await loadSummaries();
      const filtered = list.filter((s) => s.id !== entry.id);
      filtered.unshift(entry);
      await AsyncStorage.setItem(SUMMARIES_KEY, JSON.stringify(filtered));
    } catch (err) {
      console.warn("saveSummary failed", err);
      throw err;
    }
  });
}

export function deleteSummary(id: string): Promise<void> {
  return enqueueWrite(async () => {
    try {
      const list = await loadSummaries();
      await AsyncStorage.setItem(
        SUMMARIES_KEY,
        JSON.stringify(list.filter((s) => s.id !== id))
      );
    } catch (err) {
      console.warn("deleteSummary failed", err);
      throw err;
    }
  });
}

export function todayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

let idCounter = 0;
export function generateId(prefix = "id"): string {
  idCounter++;
  return `${prefix}-${Date.now()}-${idCounter}-${Math.random().toString(36).slice(2, 11)}`;
}
