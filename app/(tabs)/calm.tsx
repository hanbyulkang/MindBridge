import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import BreathingExercise from "@/components/BreathingExercise";
import GroundingExercise from "@/components/GroundingExercise";
import Colors from "@/constants/colors";

const C = Colors.light;

type Tool = "none" | "breathing" | "grounding";

export default function CalmScreen() {
  const insets = useSafeAreaInsets();
  const [activeTool, setActiveTool] = useState<Tool>("none");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : 0;

  const openTool = (t: Tool) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveTool(activeTool === t ? "none" : t);
  };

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
        <Text style={styles.title}>Calm Tools</Text>
        <Text style={styles.subtitle}>Simple exercises to ease your mind and body</Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.toolCard,
          activeTool === "breathing" && styles.toolCardActive,
          { opacity: pressed ? 0.95 : 1 },
        ]}
        onPress={() => openTool("breathing")}
      >
        <View style={styles.toolHeader}>
          <View style={[styles.toolIconWrap, { backgroundColor: C.tealLight }]}>
            <Feather name="wind" size={22} color={C.primary} />
          </View>
          <View style={styles.toolInfo}>
            <Text style={styles.toolName}>Breathing Exercise</Text>
            <Text style={styles.toolDesc}>Box breathing to calm the nervous system</Text>
          </View>
          <Feather
            name={activeTool === "breathing" ? "chevron-up" : "chevron-down"}
            size={18}
            color={C.textSecondary}
          />
        </View>

        {activeTool === "breathing" && (
          <View style={styles.toolContent}>
            <View style={styles.toolDivider} />
            <BreathingExercise />
          </View>
        )}
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.toolCard,
          activeTool === "grounding" && styles.toolCardActive,
          { opacity: pressed ? 0.95 : 1 },
        ]}
        onPress={() => openTool("grounding")}
      >
        <View style={styles.toolHeader}>
          <View style={[styles.toolIconWrap, { backgroundColor: C.greenLight }]}>
            <Feather name="layers" size={22} color={C.secondary} />
          </View>
          <View style={styles.toolInfo}>
            <Text style={styles.toolName}>Grounding Exercise</Text>
            <Text style={styles.toolDesc}>5-4-3-2-1 technique to anchor you in the present</Text>
          </View>
          <Feather
            name={activeTool === "grounding" ? "chevron-up" : "chevron-down"}
            size={18}
            color={C.textSecondary}
          />
        </View>

        {activeTool === "grounding" && (
          <View style={styles.toolContent}>
            <View style={styles.toolDivider} />
            <GroundingExercise />
          </View>
        )}
      </Pressable>

      <View style={styles.calmingPromptsCard}>
        <Text style={styles.promptsTitle}>Gentle reminders</Text>
        {[
          "This feeling will pass.",
          "You are safe in this moment.",
          "It's okay to take things one breath at a time.",
          "You don't have to have it all figured out right now.",
          "Your feelings are valid.",
        ].map((p) => (
          <View key={p} style={styles.promptRow}>
            <View style={styles.promptDot} />
            <Text style={styles.promptText}>{p}</Text>
          </View>
        ))}
      </View>

      <View style={styles.noteCard}>
        <Feather name="info" size={15} color={C.primary} style={{ marginTop: 2 }} />
        <Text style={styles.noteText}>
          These tools support emotional regulation and relaxation. They are not a substitute for professional mental health care.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: C.background },
  content: { paddingHorizontal: 20 },
  header: { marginBottom: 24 },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: C.text,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: C.textSecondary,
  },
  toolCard: {
    backgroundColor: C.card,
    borderRadius: 20,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    overflow: "hidden",
  },
  toolCardActive: {
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  toolHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
  },
  toolIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  toolInfo: { flex: 1 },
  toolName: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: C.text,
    marginBottom: 2,
  },
  toolDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
  },
  toolContent: { paddingHorizontal: 18, paddingBottom: 24 },
  toolDivider: { height: 1, backgroundColor: C.border, marginBottom: 20 },
  calmingPromptsCard: {
    backgroundColor: C.lavenderLight,
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    gap: 10,
  },
  promptsTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: C.text,
    marginBottom: 4,
  },
  promptRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  promptDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.accent,
    marginTop: 7,
    flexShrink: 0,
  },
  promptText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.text,
    lineHeight: 22,
    flex: 1,
  },
  noteCard: {
    flexDirection: "row",
    backgroundColor: C.tealLight,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  noteText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.text,
    lineHeight: 18,
  },
});
