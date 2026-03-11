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

export async function loadSummaries(): Promise<ChatSummary[]> {
  try {
    const raw = await AsyncStorage.getItem(SUMMARIES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveSummary(entry: ChatSummary): Promise<void> {
  const list = await loadSummaries();
  const filtered = list.filter((s) => s.id !== entry.id);
  filtered.unshift(entry);
  await AsyncStorage.setItem(SUMMARIES_KEY, JSON.stringify(filtered));
}

export async function deleteSummary(id: string): Promise<void> {
  const list = await loadSummaries();
  await AsyncStorage.setItem(
    SUMMARIES_KEY,
    JSON.stringify(list.filter((s) => s.id !== id))
  );
}

export function todayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
