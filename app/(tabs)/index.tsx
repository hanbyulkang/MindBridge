import React from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { COUNSELORS } from "@/constants/counselors";
import type { TranslationKey } from "@/constants/translations";
import Colors from "@/constants/colors";

const C = Colors.light;

const COUNSELOR_KEYS: Record<string, { name: TranslationKey; desc: TranslationKey }> = {
  "calm-listener": { name: "calmListenerName", desc: "calmListenerDesc" },
  "action-coach": { name: "actionCoachName", desc: "actionCoachDesc" },
  "reframer": { name: "reframerName", desc: "reframerDesc" },
  "motivator": { name: "motivatorName", desc: "motivatorDesc" },
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { t } = useLanguage();
  const counselorId = user.defaultCounselorId ?? "calm-listener";
  const counselor = COUNSELORS.find((c) => c.id === counselorId) ?? COUNSELORS[0];
  const counselorKeys = COUNSELOR_KEYS[counselorId] ?? COUNSELOR_KEYS["calm-listener"];
  const translatedName = t(counselorKeys.name);
  const translatedDesc = t(counselorKeys.desc);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return t("greetingMorning");
    if (h < 17) return t("greetingAfternoon");
    return t("greetingEvening");
  };

  const handleQuickAction = (action: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (action === "chat") router.push("/(tabs)/chat");
    else if (action === "calm") router.push("/(tabs)/calm");
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : 0;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 20, paddingBottom: botPad + 120 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>{greeting()},</Text>
        <Text style={styles.name}>{user.displayName}</Text>
        <Text style={styles.tagline}>{t("howAreYou")}</Text>
      </View>

      <Pressable
        style={({ pressed }) => [styles.counselorCard, { opacity: pressed ? 0.92 : 1 }]}
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/(tabs)/chat"); }}
      >
        <View style={[styles.counselorIconWrap, { backgroundColor: counselor.lightColor }]}>
          <Feather name={counselor.icon as any} size={24} color={counselor.color} />
        </View>
        <View style={styles.counselorInfo}>
          <Text style={styles.counselorLabel}>{t("yourCompanion")}</Text>
          <Text style={styles.counselorName}>{translatedName}</Text>
          <Text style={styles.counselorDesc}>{translatedDesc}</Text>
        </View>
        <View style={[styles.counselorArrow, { backgroundColor: counselor.lightColor }]}>
          <Feather name="arrow-right" size={16} color={counselor.color} />
        </View>
      </Pressable>

      <Text style={styles.sectionTitle}>{t("quickActionsTitle")}</Text>

      <View style={styles.quickGrid}>
        <Pressable
          style={({ pressed }) => [styles.quickCard, styles.quickCardBlue, { opacity: pressed ? 0.9 : 1 }]}
          onPress={() => handleQuickAction("chat")}
        >
          <View style={[styles.quickIcon, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
            <Feather name="message-circle" size={22} color="#fff" />
          </View>
          <Text style={styles.quickTitle}>{t("actionStartChat")}</Text>
          <Text style={styles.quickSub}>{t("actionStartChatSub")}</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.quickCard, styles.quickCardGreen, { opacity: pressed ? 0.9 : 1 }]}
          onPress={() => handleQuickAction("calm")}
        >
          <View style={[styles.quickIcon, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
            <Feather name="wind" size={22} color="#fff" />
          </View>
          <Text style={styles.quickTitle}>{t("actionBreathing")}</Text>
          <Text style={styles.quickSub}>{t("actionBreathingSub")}</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.quickCard, styles.quickCardLavender, { opacity: pressed ? 0.9 : 1 }]}
          onPress={() => handleQuickAction("calm")}
        >
          <View style={[styles.quickIcon, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
            <Feather name="layers" size={22} color="#fff" />
          </View>
          <Text style={styles.quickTitle}>{t("actionGrounding")}</Text>
          <Text style={styles.quickSub}>{t("actionGroundingSub")}</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.quickCard, styles.quickCardCoral, { opacity: pressed ? 0.9 : 1 }]}
          onPress={() => handleQuickAction("chat")}
        >
          <View style={[styles.quickIcon, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
            <Feather name="heart" size={22} color="#fff" />
          </View>
          <Text style={styles.quickTitle}>{t("actionCrisis")}</Text>
          <Text style={styles.quickSub}>{t("actionCrisisSub")}</Text>
        </Pressable>
      </View>

      <View style={styles.infoCard}>
        <Feather name="info" size={16} color={C.primary} style={{ marginTop: 2 }} />
        <Text style={styles.infoText}>{t("homeDisclaimer")}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: C.background },
  content: { paddingHorizontal: 20 },
  header: { marginBottom: 28 },
  greeting: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: C.textSecondary,
    marginBottom: 2,
  },
  name: {
    fontFamily: "Inter_700Bold",
    fontSize: 32,
    color: C.text,
    marginBottom: 8,
  },
  tagline: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: C.textSecondary,
  },
  counselorCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
    gap: 12,
  },
  counselorIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  counselorInfo: { flex: 1 },
  counselorLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 10,
    color: C.textSecondary,
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  counselorName: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: C.text,
    marginBottom: 2,
  },
  counselorDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
  },
  counselorArrow: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    color: C.text,
    marginBottom: 16,
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 24,
  },
  quickCard: {
    width: "47%",
    borderRadius: 20,
    padding: 18,
    gap: 8,
  },
  quickCardBlue: { backgroundColor: C.primary },
  quickCardGreen: { backgroundColor: C.secondary },
  quickCardLavender: { backgroundColor: C.accent },
  quickCardCoral: { backgroundColor: "#E8816E" },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  quickTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: "#fff",
  },
  quickSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
  },
  infoCard: {
    flexDirection: "row",
    backgroundColor: C.tealLight,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.text,
    lineHeight: 18,
  },
});
