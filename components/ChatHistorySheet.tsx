import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { COUNSELORS } from "@/constants/counselors";
import type { TranslationKey } from "@/constants/translations";
import { useLanguage } from "@/context/LanguageContext";
import {
  type Conversation,
  deleteConversation,
  clearAllConversations,
  previewLastMessage,
  formatRelativeTime,
} from "@/lib/conversations";
import Colors from "@/constants/colors";

const C = Colors.light;

const COUNSELOR_NAME_KEYS: Record<string, TranslationKey> = {
  "calm-listener": "calmListenerName",
  "action-coach": "actionCoachName",
  "reframer": "reframerName",
  "motivator": "motivatorName",
};

interface Props {
  visible: boolean;
  conversations: Conversation[];
  currentConversationId: string | null;
  onClose: () => void;
  onSelect: (conv: Conversation) => void;
  onNewChat: () => void;
  onChanged: () => void;
}

export default function ChatHistorySheet({
  visible,
  conversations,
  currentConversationId,
  onClose,
  onSelect,
  onNewChat,
  onChanged,
}: Props) {
  const insets = useSafeAreaInsets();
  const { t, language } = useLanguage();
  const [filterCounselorId, setFilterCounselorId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!filterCounselorId) return conversations;
    return conversations.filter((c) => c.counselorId === filterCounselorId);
  }, [conversations, filterCounselorId]);

  const confirmDelete = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const doDelete = async () => {
      await deleteConversation(id);
      onChanged();
    };
    if (Platform.OS === "web") {
      const ok = window.confirm(t("chatHistoryDeleteConfirmBody"));
      if (ok) doDelete();
      return;
    }
    Alert.alert(
      t("chatHistoryDeleteConfirmTitle"),
      t("chatHistoryDeleteConfirmBody"),
      [
        { text: t("chatHistoryCancel"), style: "cancel" },
        { text: t("chatHistoryDelete"), style: "destructive", onPress: doDelete },
      ]
    );
  };

  const confirmClearAll = () => {
    if (conversations.length === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const doClear = async () => {
      await clearAllConversations();
      onChanged();
    };
    if (Platform.OS === "web") {
      const ok = window.confirm(t("chatHistoryClearAllBody"));
      if (ok) doClear();
      return;
    }
    Alert.alert(
      t("chatHistoryClearAllTitle"),
      t("chatHistoryClearAllBody"),
      [
        { text: t("chatHistoryCancel"), style: "cancel" },
        { text: t("chatHistoryDelete"), style: "destructive", onPress: doClear },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { paddingBottom: insets.bottom + 16, maxHeight: "85%" }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.grabber} />

          <View style={styles.headerRow}>
            <Text style={styles.title}>{t("chatHistoryTitle")}</Text>
            <View style={styles.headerActions}>
              <Pressable
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onNewChat(); }}
                style={({ pressed }) => [styles.headerBtn, { opacity: pressed ? 0.7 : 1 }]}
              >
                <Feather name="edit-2" size={14} color={C.primary} />
                <Text style={styles.headerBtnText}>{t("chatHistoryNewChat")}</Text>
              </Pressable>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <Pressable
              onPress={() => setFilterCounselorId(null)}
              style={({ pressed }) => [
                styles.filterChip,
                !filterCounselorId && styles.filterChipActive,
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text style={[styles.filterChipText, !filterCounselorId && styles.filterChipTextActive]}>
                {t("chatHistoryAllCounselors")}
              </Text>
            </Pressable>
            {COUNSELORS.map((c) => {
              const active = filterCounselorId === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setFilterCounselorId(active ? null : c.id)}
                  style={({ pressed }) => [
                    styles.filterChip,
                    active && { backgroundColor: c.lightColor, borderColor: c.color },
                    { opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <View style={[styles.filterChipDot, { backgroundColor: c.color }]} />
                  <Text style={[styles.filterChipText, active && { color: c.color, fontFamily: "Inter_600SemiBold" }]}>
                    {t(COUNSELOR_NAME_KEYS[c.id] ?? "calmListenerName")}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {filtered.length === 0 ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <Feather name="message-square" size={28} color={C.textSecondary} />
              </View>
              <Text style={styles.emptyText}>{t("chatHistoryEmpty")}</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} style={styles.list}>
              {filtered.map((conv) => {
                const counselor =
                  COUNSELORS.find((c) => c.id === conv.counselorId) ?? COUNSELORS[0];
                const counselorName = t(COUNSELOR_NAME_KEYS[conv.counselorId] ?? "calmListenerName");
                const title = conv.title || t("chatHistoryUntitled");
                const preview = previewLastMessage(conv);
                const isCurrent = conv.id === currentConversationId;
                return (
                  <Pressable
                    key={conv.id}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onSelect(conv); }}
                    style={({ pressed }) => [
                      styles.row,
                      isCurrent && styles.rowActive,
                      { opacity: pressed ? 0.85 : 1 },
                    ]}
                  >
                    <View style={[styles.rowAvatar, { backgroundColor: counselor.lightColor }]}>
                      <Feather name={counselor.icon as any} size={18} color={counselor.color} />
                    </View>
                    <View style={styles.rowContent}>
                      <View style={styles.rowTopLine}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {title}
                        </Text>
                        <Text style={styles.rowTime}>{formatRelativeTime(conv.updatedAt, language)}</Text>
                      </View>
                      <Text style={styles.rowMeta}>
                        {counselorName} · {conv.messages.length} {t("chatHistoryMessageCount")}
                      </Text>
                      {preview ? (
                        <Text style={styles.rowPreview} numberOfLines={1}>
                          {preview}
                        </Text>
                      ) : null}
                    </View>
                    <Pressable
                      hitSlop={10}
                      onPress={(e) => { e.stopPropagation(); confirmDelete(conv.id); }}
                      style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.6 : 1 }]}
                    >
                      <Feather name="trash-2" size={16} color={C.textSecondary} />
                    </Pressable>
                  </Pressable>
                );
              })}

              {conversations.length > 0 && (
                <Pressable
                  onPress={confirmClearAll}
                  style={({ pressed }) => [styles.clearAllBtn, { opacity: pressed ? 0.7 : 1 }]}
                >
                  <Feather name="trash" size={14} color="#D0342C" />
                  <Text style={styles.clearAllText}>{t("chatHistoryDeleteAll")}</Text>
                </Pressable>
              )}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: C.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    alignSelf: "center",
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: { fontFamily: "Inter_700Bold", fontSize: 20, color: C.text },
  headerActions: { flexDirection: "row", gap: 8 },
  headerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.tealLight,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  headerBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: C.primary,
  },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 12,
    paddingRight: 12,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.background,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  filterChipActive: {
    backgroundColor: C.tealLight,
    borderColor: C.primary,
  },
  filterChipDot: { width: 6, height: 6, borderRadius: 3 },
  filterChipText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: C.textSecondary,
  },
  filterChipTextActive: {
    color: C.primary,
    fontFamily: "Inter_600SemiBold",
  },
  list: { flexGrow: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    marginBottom: 4,
  },
  rowActive: { backgroundColor: C.inputBg },
  rowAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  rowContent: { flex: 1, gap: 2 },
  rowTopLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  rowTitle: {
    flex: 1,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: C.text,
  },
  rowTime: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textSecondary,
  },
  rowMeta: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textSecondary,
  },
  rowPreview: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
    marginTop: 2,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyWrap: {
    paddingVertical: 48,
    alignItems: "center",
    gap: 12,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: C.inputBg,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  clearAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    marginTop: 8,
  },
  clearAllText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: "#D0342C",
  },
});
