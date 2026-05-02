import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const SETTINGS_KEY = "apc_notification_settings";

export interface NotificationSettings {
  enabled: boolean;
  hour: number;
  minute: number;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: false,
  hour: 21,
  minute: 0,
};

const MESSAGES_EN: { title: string; body: string }[] = [
  { title: "MindBridge", body: "How is your day going?" },
  { title: "Just checking in", body: "Take a moment to breathe. How are you feeling?" },
  { title: "A gentle pause", body: "Your feelings matter. What's on your mind today?" },
  { title: "MindBridge", body: "No pressure — I'm here whenever you'd like to talk." },
  { title: "A small reminder", body: "You've made it through every hard day so far." },
  { title: "Take a moment", body: "Even a minute of stillness counts. Want to try a breath?" },
  { title: "MindBridge", body: "How are you, really? It's okay to not be okay." },
];

const MESSAGES_KO: { title: string; body: string }[] = [
  { title: "MindBridge", body: "어떤 하루를 보내고 있나요?" },
  { title: "잠깐 안부 인사", body: "깊게 한 번 숨을 쉬어볼까요? 지금 기분은 어떠세요?" },
  { title: "잠깐의 쉼", body: "당신의 감정은 소중해요. 오늘은 무슨 생각을 하고 계신가요?" },
  { title: "MindBridge", body: "부담 없이 — 이야기하고 싶을 때 언제든 여기 있을게요." },
  { title: "작은 다독임", body: "오늘까지 잘 견뎌온 당신을 응원해요." },
  { title: "잠시만요", body: "1분의 고요도 충분해요. 호흡 운동 한 번 해볼까요?" },
  { title: "MindBridge", body: "정말 괜찮으세요? 괜찮지 않아도 괜찮아요." },
];

export async function loadNotificationSettings(): Promise<NotificationSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_NOTIFICATION_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_NOTIFICATION_SETTINGS;
  }
}

export async function saveNotificationSettings(settings: NotificationSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn("notification settings save failed", err);
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === "granted") return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === "granted";
  } catch (err) {
    console.warn("notification permission failed", err);
    return false;
  }
}

export async function cancelAllScheduled(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (err) {
    console.warn("notification cancel failed", err);
  }
}

export async function scheduleDailyReminder(
  hour: number,
  minute: number,
  language: "en" | "ko"
): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    await cancelAllScheduled();
    const messages = language === "ko" ? MESSAGES_KO : MESSAGES_EN;
    const startIndex = Math.floor(Math.random() * messages.length);
    for (let weekday = 1; weekday <= 7; weekday++) {
      const msg = messages[(startIndex + weekday - 1) % messages.length];
      await Notifications.scheduleNotificationAsync({
        content: {
          title: msg.title,
          body: msg.body,
          sound: "default",
        },
        trigger: {
          weekday,
          hour,
          minute,
          repeats: true,
        } as any,
      });
    }
    return true;
  } catch (err) {
    console.warn("schedule daily reminder failed", err);
    return false;
  }
}

let applyInFlight: Promise<void> | null = null;

export async function applyNotificationSettings(
  settings: NotificationSettings,
  language: "en" | "ko"
): Promise<void> {
  if (Platform.OS === "web") return;
  if (applyInFlight) {
    try { await applyInFlight; } catch { /* ignore */ }
  }
  applyInFlight = (async () => {
    if (!settings.enabled) {
      await cancelAllScheduled();
      return;
    }
    await scheduleDailyReminder(settings.hour, settings.minute, language);
  })();
  try {
    await applyInFlight;
  } finally {
    applyInFlight = null;
  }
}

export function formatTime(hour: number, minute: number, language: "en" | "ko"): string {
  const mm = String(minute).padStart(2, "0");
  if (language === "ko") {
    if (hour === 0) return `오전 12:${mm}`;
    if (hour < 12) return `오전 ${hour}:${mm}`;
    if (hour === 12) return `오후 12:${mm}`;
    return `오후 ${hour - 12}:${mm}`;
  }
  if (hour === 0) return `12:${mm} AM`;
  if (hour < 12) return `${hour}:${mm} AM`;
  if (hour === 12) return `12:${mm} PM`;
  return `${hour - 12}:${mm} PM`;
}

export const TIME_OPTIONS: { hour: number; minute: number }[] = [
  { hour: 7, minute: 0 },
  { hour: 8, minute: 0 },
  { hour: 9, minute: 0 },
  { hour: 12, minute: 0 },
  { hour: 15, minute: 0 },
  { hour: 18, minute: 0 },
  { hour: 20, minute: 0 },
  { hour: 21, minute: 0 },
  { hour: 22, minute: 0 },
];
