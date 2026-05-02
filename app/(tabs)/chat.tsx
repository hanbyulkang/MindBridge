import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Platform,
  ScrollView,
  Modal,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useFocusEffect } from "expo-router";
import { fetch } from "expo/fetch";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import MessageBubble, { type Message } from "@/components/MessageBubble";
import TypingIndicator from "@/components/TypingIndicator";
import ChatInput from "@/components/ChatInput";
import CrisisModal from "@/components/CrisisModal";
import ChatHistorySheet from "@/components/ChatHistorySheet";
import { COUNSELORS, detectCrisis } from "@/constants/counselors";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { getApiUrl } from "@/lib/query-client";
import { loadSummaries, saveSummary, todayDateString, generateId } from "@/constants/summaries";
import {
  loadConversations,
  upsertConversation,
  newConversationId,
  deriveTitle,
  type Conversation,
} from "@/lib/conversations";
import type { TranslationKey } from "@/constants/translations";
import Colors from "@/constants/colors";

const C = Colors.light;

const COUNSELOR_KEYS: Record<string, { name: TranslationKey; desc: TranslationKey }> = {
  "calm-listener": { name: "calmListenerName", desc: "calmListenerDesc" },
  "action-coach": { name: "actionCoachName", desc: "actionCoachDesc" },
  "reframer": { name: "reframerName", desc: "reframerDesc" },
  "motivator": { name: "motivatorName", desc: "motivatorDesc" },
};

function uid(): string {
  return generateId("msg");
}

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showTyping, setShowTyping] = useState(false);
  const [crisisVisible, setCrisisVisible] = useState(false);
  const [counselorPickerVisible, setCounselorPickerVisible] = useState(false);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastKind, setToastKind] = useState<"success" | "error">("success");
  const [journalEntries, setJournalEntries] = useState<any[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [conversationCreatedAt, setConversationCreatedAt] = useState<number | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const [selectedCounselorId, setSelectedCounselorId] = useState(
    user.defaultCounselorId ?? "calm-listener"
  );

  const counselor = COUNSELORS.find((c) => c.id === selectedCounselorId) ?? COUNSELORS[0];
  const counselorKeys = COUNSELOR_KEYS[selectedCounselorId] ?? COUNSELOR_KEYS["calm-listener"];
  const translatedName = t(counselorKeys.name);
  const translatedDesc = t(counselorKeys.desc);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const TAB_HEIGHT = Platform.OS === "web" ? 84 : Platform.OS === "ios" ? 49 : 56;
  const botPad = insets.bottom + TAB_HEIGHT;

  const refreshConversations = useCallback(async () => {
    const list = await loadConversations();
    setConversations(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSummaries().then((s) => setJournalEntries(s.slice(0, 7)));
      refreshConversations();
    }, [refreshConversations])
  );

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  const suggestedPrompts = [
    t("suggestedPrompt1"),
    t("suggestedPrompt2"),
    t("suggestedPrompt3"),
    t("suggestedPrompt4"),
    t("suggestedPrompt5"),
    t("suggestedPrompt6"),
  ];

  const showToast = (message: string, kind: "success" | "error" = "success") => {
    setToastMessage(message);
    setToastKind(kind);
    setToastVisible(true);
    Animated.sequence([
      Animated.timing(toastOpacity, { toValue: 1, duration: 250, useNativeDriver: false }),
      Animated.delay(2200),
      Animated.timing(toastOpacity, { toValue: 0, duration: 350, useNativeDriver: false }),
    ]).start(() => setToastVisible(false));
  };

  const persistConversation = useCallback(
    async (msgs: Message[], convId: string, createdAt: number) => {
      if (msgs.length === 0) return;
      try {
        const conv: Conversation = {
          id: convId,
          counselorId: selectedCounselorId,
          title: deriveTitle(msgs),
          messages: msgs.map((m) => ({ id: m.id, role: m.role, content: m.content })),
          createdAt,
          updatedAt: Date.now(),
        };
        await upsertConversation(conv);
        await refreshConversations();
      } catch (err) {
        console.warn("persistConversation failed", err);
      }
    },
    [selectedCounselorId, refreshConversations]
  );

  const startNewConversation = useCallback(() => {
    setMessages([]);
    setCurrentConversationId(null);
    setConversationCreatedAt(null);
  }, []);

  const handleSelectConversation = useCallback((conv: Conversation) => {
    setMessages(
      conv.messages.map((m) => ({ id: m.id, role: m.role as Message["role"], content: m.content }))
    );
    setCurrentConversationId(conv.id);
    setConversationCreatedAt(conv.createdAt);
    setSelectedCounselorId(conv.counselorId);
    setHistoryVisible(false);
  }, []);

  const handleSaveSession = useCallback(async () => {
    if (isSaving || messages.length === 0) return;
    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const baseUrl = getApiUrl();
      const chatHistory = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await fetch(`${baseUrl}api/summarize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: chatHistory,
          counselorId: selectedCounselorId,
          language,
        }),
      });

      if (!res.ok) throw new Error("Summarize failed");
      const data = await res.json() as { summary: string; mood: string };

      await saveSummary({
        id: generateId("sum"),
        date: todayDateString(),
        timestamp: Date.now(),
        counselorId: selectedCounselorId,
        counselorName: translatedName,
        summary: data.summary,
        mood: data.mood ?? (language === "ko" ? "성찰적" : "reflective"),
        messageCount: messages.length,
      });

      const updated = await loadSummaries();
      setJournalEntries(updated.slice(0, 7));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(t("chatSavedToast"), "success");
    } catch (err) {
      console.warn("save session failed", err);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast(t("chatSaveErrorToast"), "error");
    } finally {
      setIsSaving(false);
    }
  }, [isSaving, messages, selectedCounselorId, language, translatedName, t]);

  const handleSend = useCallback(async (text: string) => {
    if (isStreaming) return;
    if (detectCrisis(text)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setCrisisVisible(true);
    }

    let convId = currentConversationId;
    let createdAt = conversationCreatedAt;
    if (!convId) {
      convId = newConversationId();
      createdAt = Date.now();
      setCurrentConversationId(convId);
      setConversationCreatedAt(createdAt);
    }

    const currentMessages = [...messages];
    const userMsg: Message = { id: uid(), role: "user", content: text };
    const afterUser = [...currentMessages, userMsg];
    setMessages(afterUser);
    setIsStreaming(true);
    setShowTyping(true);

    persistConversation(afterUser, convId, createdAt!);

    let fullContent = "";
    const assistantId = uid();

    try {
      const baseUrl = getApiUrl();
      const chatHistory = [
        ...currentMessages.map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: text },
      ];

      const response = await fetch(`${baseUrl}api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          messages: chatHistory,
          counselorId: selectedCounselorId,
          language,
          journalContext: journalEntries,
        }),
      });

      if (!response.ok) throw new Error("Failed to get response");
      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";
      let assistantAdded = false;
      let finalMessages: Message[] = afterUser;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              fullContent += parsed.content;
              if (!assistantAdded) {
                setShowTyping(false);
                const assistantMsg: Message = {
                  id: assistantId,
                  role: "assistant",
                  content: fullContent,
                };
                finalMessages = [...afterUser, assistantMsg];
                setMessages(finalMessages);
                assistantAdded = true;
              } else {
                finalMessages = [
                  ...afterUser,
                  { id: assistantId, role: "assistant", content: fullContent },
                ];
                setMessages(finalMessages);
              }
            }
          } catch (parseErr) {
            console.warn("stream chunk parse failed", parseErr);
          }
        }
      }

      if (assistantAdded) {
        await persistConversation(finalMessages, convId, createdAt!);
      }
    } catch (err) {
      console.warn("chat stream failed", err);
      setShowTyping(false);
      let errorMessages: Message[];
      if (fullContent) {
        errorMessages = [
          ...afterUser,
          { id: assistantId, role: "assistant", content: fullContent },
          { id: uid(), role: "assistant", content: t("chatError") },
        ];
      } else {
        errorMessages = [
          ...afterUser,
          { id: uid(), role: "assistant", content: t("chatError") },
        ];
      }
      setMessages(errorMessages);
      await persistConversation(errorMessages, convId, createdAt!);
    } finally {
      setIsStreaming(false);
      setShowTyping(false);
    }
  }, [
    isStreaming,
    messages,
    currentConversationId,
    conversationCreatedAt,
    selectedCounselorId,
    language,
    journalEntries,
    persistConversation,
    t,
  ]);

  const reversed = [...messages].reverse();
  const isEmpty = messages.length === 0;

  return (
    <View style={[styles.flex, { backgroundColor: C.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <Pressable
          style={({ pressed }) => [styles.counselorPill, { opacity: pressed ? 0.82 : 1 }]}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setCounselorPickerVisible(true); }}
        >
          <View style={[styles.pillDot, { backgroundColor: counselor.color }]} />
          <Text style={styles.counselorPillName}>{translatedName}</Text>
          <Feather name="chevron-down" size={14} color={C.textSecondary} />
        </Pressable>

        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [styles.headerBtn, { opacity: pressed ? 0.7 : 1 }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setHistoryVisible(true); }}
          >
            <Feather name="clock" size={16} color={C.primary} />
          </Pressable>
          {messages.length > 0 && (
            <>
              <Pressable
                style={({ pressed }) => [
                  styles.headerBtn,
                  { backgroundColor: isSaving ? C.inputBg : C.tealLight, opacity: pressed ? 0.7 : 1 },
                ]}
                onPress={handleSaveSession}
                disabled={isSaving}
              >
                <Feather
                  name={isSaving ? "loader" : "bookmark"}
                  size={16}
                  color={isSaving ? C.textSecondary : C.primary}
                />
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.headerBtn, { opacity: pressed ? 0.7 : 1 }]}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); startNewConversation(); }}
              >
                <Feather name="edit-2" size={16} color={C.primary} />
              </Pressable>
            </>
          )}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={0}
      >
        {isEmpty ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.emptyContainer, { paddingBottom: botPad + 20 }]}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[styles.emptyIconWrap, { backgroundColor: counselor.lightColor }]}>
              <Feather name={counselor.icon as any} size={32} color={counselor.color} />
            </View>
            <Text style={styles.emptyTitle}>
              {t("chatGreetingPrefix")}{translatedName}{t("chatGreetingSuffix")}
            </Text>
            <Text style={styles.emptyBody}>{translatedDesc}</Text>
            <Text style={styles.emptyBody2}>{t("chatEmptyBody")}</Text>

            <View style={styles.chipList}>
              {suggestedPrompts.map((p) => (
                <Pressable
                  key={p}
                  style={({ pressed }) => [styles.chip, { opacity: pressed ? 0.78 : 1 }]}
                  onPress={() => handleSend(p)}
                >
                  <Text style={styles.chipText}>{p}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        ) : (
          <FlatList
            data={reversed}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <MessageBubble message={item} />}
            inverted={messages.length > 0}
            ListHeaderComponent={showTyping ? <TypingIndicator /> : null}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.listContent, { paddingTop: botPad + 8 }]}
          />
        )}

        <View style={{ paddingBottom: botPad }}>
          <ChatInput onSend={handleSend} disabled={isStreaming} placeholder={t("chatPlaceholder")} />
        </View>
      </KeyboardAvoidingView>

      {toastVisible && (
        <Animated.View
          style={[
            styles.toast,
            {
              opacity: toastOpacity,
              bottom: botPad + 80,
              backgroundColor: toastKind === "error" ? "#D0342C" : "#1F1F1F",
            },
          ]}
        >
          <Feather name={toastKind === "error" ? "alert-circle" : "check-circle"} size={15} color="#fff" />
          <Text style={styles.toastText}>{toastMessage}</Text>
        </Animated.View>
      )}

      <CrisisModal
        visible={crisisVisible}
        onClose={() => setCrisisVisible(false)}
        onGoToCalm={() => router.push("/(tabs)/calm")}
      />

      <ChatHistorySheet
        visible={historyVisible}
        conversations={conversations}
        currentConversationId={currentConversationId}
        onClose={() => setHistoryVisible(false)}
        onSelect={handleSelectConversation}
        onNewChat={() => { startNewConversation(); setHistoryVisible(false); }}
        onChanged={refreshConversations}
      />

      <Modal
        visible={counselorPickerVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCounselorPickerVisible(false)}
      >
        <Pressable style={styles.pickerOverlay} onPress={() => setCounselorPickerVisible(false)}>
          <View style={[styles.pickerSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.grabber} />
            <Text style={styles.pickerTitle}>{t("chooseCounselor")}</Text>
            {COUNSELORS.map((c) => {
              const keys = COUNSELOR_KEYS[c.id] ?? COUNSELOR_KEYS["calm-listener"];
              return (
                <Pressable
                  key={c.id}
                  style={({ pressed }) => [
                    styles.pickerRow,
                    selectedCounselorId === c.id && styles.pickerRowActive,
                    { opacity: pressed ? 0.85 : 1 },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    if (c.id !== selectedCounselorId && messages.length > 0) {
                      startNewConversation();
                    }
                    setSelectedCounselorId(c.id);
                    setCounselorPickerVisible(false);
                  }}
                >
                  <View style={[styles.pickerIcon, { backgroundColor: c.lightColor }]}>
                    <Feather name={c.icon as any} size={20} color={c.color} />
                  </View>
                  <View style={styles.pickerInfo}>
                    <Text style={styles.pickerName}>{t(keys.name)}</Text>
                    <Text style={styles.pickerStyle}>{t(keys.desc)}</Text>
                  </View>
                  {selectedCounselorId === c.id && (
                    <Feather name="check" size={18} color={c.color} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: C.background,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  counselorPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.card,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: C.border,
  },
  pillDot: { width: 8, height: 8, borderRadius: 4 },
  counselorPillName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: C.text,
  },
  headerActions: {
    flexDirection: "row",
    gap: 8,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: C.tealLight,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: { paddingVertical: 12 },
  emptyContainer: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingTop: 20,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: C.text,
    marginBottom: 8,
    textAlign: "center",
  },
  emptyBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 4,
  },
  emptyBody2: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: C.text,
    textAlign: "center",
    marginBottom: 24,
  },
  chipList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
  },
  chip: {
    backgroundColor: C.card,
    borderRadius: 20,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.text,
  },
  toast: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#1a1a2e",
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  toastText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: "#fff",
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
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
    marginBottom: 20,
  },
  pickerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: C.text,
    marginBottom: 16,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  pickerRowActive: {
    backgroundColor: C.inputBg,
  },
  pickerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerInfo: { flex: 1 },
  pickerName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: C.text,
    marginBottom: 2,
  },
  pickerStyle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
  },
});
