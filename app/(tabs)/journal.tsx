import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
  Modal,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLanguage } from "@/context/LanguageContext";
import {
  type ChatSummary,
  loadSummaries,
  deleteSummary,
} from "@/constants/summaries";
import { COUNSELORS } from "@/constants/counselors";
import Colors from "@/constants/colors";

const C = Colors.light;

const MOOD_COLORS: Record<string, string> = {
  anxious: "#E8816E",
  overwhelmed: "#E8816E",
  sad: "#9485C2",
  hopeful: "#72B58A",
  grateful: "#72B58A",
  reflective: "#5B9FD4",
  tired: "#9485C2",
  calm: "#72B58A",
  default: "#5B9FD4",
};

function getMoodColor(mood: string): string {
  const lower = mood.toLowerCase();
  for (const key of Object.keys(MOOD_COLORS)) {
    if (lower.includes(key)) return MOOD_COLORS[key];
  }
  return MOOD_COLORS.default;
}

function buildCalendar(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function dateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export default function JournalScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [summaries, setSummaries] = useState<ChatSummary[]>([]);
  const [selectedEntry, setSelectedEntry] = useState<ChatSummary | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : 0;

  useFocusEffect(
    useCallback(() => {
      loadSummaries().then(setSummaries);
    }, [])
  );

  const months = t("journalMonths").split(",");
  const days = t("journalDays").split(",");

  const cells = buildCalendar(year, month);

  const entriesByDate: Record<string, ChatSummary[]> = {};
  for (const s of summaries) {
    if (!entriesByDate[s.date]) entriesByDate[s.date] = [];
    entriesByDate[s.date].push(s);
  }

  const todayStr = dateStr(today.getFullYear(), today.getMonth(), today.getDate());

  const prevMonth = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  };

  const handleDayPress = (day: number) => {
    const ds = dateStr(year, month, day);
    const entries = entriesByDate[ds];
    if (entries && entries.length > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedEntry(entries[0]);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      t("journalDeleteConfirm"),
      t("journalDeleteConfirmMsg"),
      [
        { text: t("journalDeleteConfirmNo"), style: "cancel" },
        {
          text: t("journalDeleteConfirmYes"),
          style: "destructive",
          onPress: async () => {
            await deleteSummary(id);
            setSummaries(await loadSummaries());
            setSelectedEntry(null);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  const counselorFor = (id: string) =>
    COUNSELORS.find((c) => c.id === id) ?? COUNSELORS[0];

  const recentEntries = summaries.slice(0, 20);

  return (
    <View style={[styles.root, { backgroundColor: C.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad + 20, paddingBottom: botPad + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.pageTitle}>{t("journalTitle")}</Text>

        <View style={styles.calCard}>
          <View style={styles.calHeader}>
            <Pressable
              onPress={prevMonth}
              style={({ pressed }) => [styles.navBtn, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Feather name="chevron-left" size={20} color={C.text} />
            </Pressable>
            <Text style={styles.monthLabel}>
              {months[month]} {year}
            </Text>
            <Pressable
              onPress={nextMonth}
              style={({ pressed }) => [styles.navBtn, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Feather name="chevron-right" size={20} color={C.text} />
            </Pressable>
          </View>

          <View style={styles.dayRow}>
            {days.map((d) => (
              <Text key={d} style={styles.dayLabel}>{d}</Text>
            ))}
          </View>

          <View style={styles.grid}>
            {Array.from({ length: Math.ceil(cells.length / 7) }, (_, wi) => (
              <View key={wi} style={styles.weekRow}>
                {cells.slice(wi * 7, wi * 7 + 7).map((day, di) => {
                  const i = wi * 7 + di;
                  if (!day) return <View key={`empty-${i}`} style={styles.cell} />;
                  const ds = dateStr(year, month, day);
                  const hasEntry = !!entriesByDate[ds];
                  const isToday = ds === todayStr;
                  const entryColors = hasEntry
                    ? entriesByDate[ds].map((e) => getMoodColor(e.mood))
                    : [];

                  return (
                    <Pressable
                      key={ds}
                      style={({ pressed }) => [
                        styles.cell,
                        isToday && styles.cellToday,
                        hasEntry && styles.cellHasEntry,
                        { opacity: pressed && hasEntry ? 0.7 : 1 },
                      ]}
                      onPress={() => handleDayPress(day)}
                    >
                      <Text
                        style={[
                          styles.cellText,
                          isToday && styles.cellTextToday,
                          hasEntry && styles.cellTextEntry,
                        ]}
                      >
                        {day}
                      </Text>
                      {hasEntry && (
                        <View style={styles.dotRow}>
                          {entryColors.slice(0, 3).map((color, di) => (
                            <View
                              key={di}
                              style={[styles.dot, { backgroundColor: color }]}
                            />
                          ))}
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {recentEntries.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Feather name="book-open" size={36} color={C.textSecondary} />
            <Text style={styles.emptyTitle}>{t("journalEmpty")}</Text>
            <Text style={styles.emptyBody}>{t("journalEmptyBody")}</Text>
          </View>
        ) : (
          <View>
            {recentEntries.map((entry) => {
              const c = counselorFor(entry.counselorId);
              const d = new Date(entry.timestamp);
              const label =
                entry.date === todayStr
                  ? t("journalToday")
                  : `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;

              return (
                <Pressable
                  key={entry.id}
                  style={({ pressed }) => [styles.entryCard, { opacity: pressed ? 0.88 : 1 }]}
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSelectedEntry(entry); }}
                >
                  <View style={styles.entryTop}>
                    <View style={[styles.entryIcon, { backgroundColor: c.lightColor }]}>
                      <Feather name={c.icon as any} size={16} color={c.color} />
                    </View>
                    <View style={styles.entryMeta}>
                      <Text style={styles.entryDate}>{label}</Text>
                      <Text style={styles.entryCounselor}>
                        {t("journalWith")} {c.name} · {entry.messageCount} {t("journalMessages")}
                      </Text>
                    </View>
                    <View style={[styles.moodBadge, { backgroundColor: getMoodColor(entry.mood) + "22" }]}>
                      <Text style={[styles.moodText, { color: getMoodColor(entry.mood) }]}>
                        {entry.mood}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.entrySummary} numberOfLines={3}>
                    {entry.summary}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={!!selectedEntry}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedEntry(null)}
      >
        {selectedEntry && (
          <Pressable style={styles.overlay} onPress={() => setSelectedEntry(null)}>
            <Pressable style={[styles.detailSheet, { paddingBottom: insets.bottom + 24 }]} onPress={() => {}}>
              <View style={styles.grabber} />
              {(() => {
                const c = counselorFor(selectedEntry.counselorId);
                const d = new Date(selectedEntry.timestamp);
                const dateLabel =
                  selectedEntry.date === todayStr
                    ? t("journalToday")
                    : d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
                return (
                  <>
                    <View style={styles.detailHeader}>
                      <View>
                        <Text style={styles.detailDate}>{dateLabel}</Text>
                        <Text style={styles.detailCounselor}>
                          {t("journalWith")} {c.name} · {selectedEntry.messageCount} {t("journalMessages")}
                        </Text>
                      </View>
                      <View style={[styles.moodBadge, { backgroundColor: getMoodColor(selectedEntry.mood) + "22" }]}>
                        <Text style={[styles.moodText, { color: getMoodColor(selectedEntry.mood) }]}>
                          {selectedEntry.mood}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.detailSummary}>{selectedEntry.summary}</Text>
                    <Pressable
                      style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.7 : 1 }]}
                      onPress={() => handleDelete(selectedEntry.id)}
                    >
                      <Feather name="trash-2" size={15} color={C.coral} />
                      <Text style={styles.deleteBtnText}>{t("journalDeleteEntry")}</Text>
                    </Pressable>
                  </>
                );
              })()}
            </Pressable>
          </Pressable>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20 },
  pageTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: C.text,
    marginBottom: 20,
  },
  calCard: {
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  calHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  navBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: C.inputBg,
  },
  monthLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: C.text,
  },
  dayRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  dayLabel: {
    flex: 1,
    textAlign: "center",
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: C.textSecondary,
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: "column",
  },
  weekRow: {
    flexDirection: "row",
  },
  cell: {
    flex: 1,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    gap: 2,
  },
  cellToday: {
    backgroundColor: C.primary + "18",
  },
  cellHasEntry: {
    backgroundColor: C.inputBg,
  },
  cellText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.text,
  },
  cellTextToday: {
    fontFamily: "Inter_700Bold",
    color: C.primary,
  },
  cellTextEntry: {
    fontFamily: "Inter_600SemiBold",
  },
  dotRow: {
    flexDirection: "row",
    gap: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: C.text,
  },
  emptyBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  entryCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  entryTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  entryIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  entryMeta: { flex: 1 },
  entryDate: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: C.text,
    marginBottom: 1,
  },
  entryCounselor: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
  },
  moodBadge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  moodText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
  },
  entrySummary: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    lineHeight: 21,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  detailSheet: {
    backgroundColor: C.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 16,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    alignSelf: "center",
    marginBottom: 8,
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  detailDate: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: C.text,
    marginBottom: 2,
  },
  detailCounselor: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
  },
  detailSummary: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: C.text,
    lineHeight: 24,
  },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 8,
  },
  deleteBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: C.coral,
  },
});
