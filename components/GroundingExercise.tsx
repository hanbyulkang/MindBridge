import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";

const C = Colors.light;

const STEPS = [
  {
    count: 5,
    sense: "See",
    icon: "eye" as const,
    color: "#5B9FD4",
    light: "#E8F4F8",
    prompt: "Name 5 things you can see around you right now.",
    example: "e.g. a lamp, a window, your hands, a plant, the ceiling",
  },
  {
    count: 4,
    sense: "Touch",
    icon: "move" as const,
    color: "#72B58A",
    light: "#E8F5EC",
    prompt: "Name 4 things you can physically feel or touch.",
    example: "e.g. the chair beneath you, your clothes, the floor, your phone",
  },
  {
    count: 3,
    sense: "Hear",
    icon: "headphones" as const,
    color: "#9485C2",
    light: "#F0EDF8",
    prompt: "Name 3 things you can hear right now.",
    example: "e.g. distant traffic, your breathing, a fan humming",
  },
  {
    count: 2,
    sense: "Smell",
    icon: "feather" as const,
    color: "#E8816E",
    light: "#FDF0EE",
    prompt: "Name 2 things you can smell (or scents you like).",
    example: "e.g. coffee, fresh air, your hand lotion",
  },
  {
    count: 1,
    sense: "Taste",
    icon: "coffee" as const,
    color: "#B08BBD",
    light: "#F4EEF7",
    prompt: "Name 1 thing you can taste right now.",
    example: "e.g. toothpaste, water, a snack",
  },
];

export default function GroundingExercise() {
  const [step, setStep] = useState(-1);
  const [done, setDone] = useState(false);

  const start = () => { setStep(0); setDone(false); };
  const reset = () => { setStep(-1); setDone(false); };

  const next = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step < STEPS.length - 1) setStep((s) => s + 1);
    else setDone(true);
  };

  if (done) {
    return (
      <View style={styles.doneContainer}>
        <View style={[styles.doneIcon, { backgroundColor: "#E8F5EC" }]}>
          <Feather name="check-circle" size={32} color={C.secondary} />
        </View>
        <Text style={styles.doneTitle}>You did it</Text>
        <Text style={styles.doneBody}>
          Take a deep breath. You've just helped your mind reconnect with the present moment. How do you feel?
        </Text>
        <Pressable
          style={({ pressed }) => [styles.startBtn, { opacity: pressed ? 0.88 : 1, backgroundColor: C.secondary }]}
          onPress={reset}
        >
          <Text style={styles.startBtnText}>Go again</Text>
        </Pressable>
      </View>
    );
  }

  if (step === -1) {
    return (
      <View style={styles.idleContainer}>
        <Text style={styles.idleTitle}>5-4-3-2-1 Grounding</Text>
        <Text style={styles.idleBody}>
          This exercise uses your senses to bring your attention to the present moment — away from anxious thoughts.
        </Text>
        <View style={styles.stepsPreview}>
          {STEPS.map((s) => (
            <View key={s.sense} style={styles.previewRow}>
              <View style={[styles.previewIcon, { backgroundColor: s.light }]}>
                <Feather name={s.icon} size={14} color={s.color} />
              </View>
              <Text style={styles.previewText}>
                <Text style={[styles.previewCount, { color: s.color }]}>{s.count} </Text>
                things you can {s.sense.toLowerCase()}
              </Text>
            </View>
          ))}
        </View>
        <Pressable
          style={({ pressed }) => [styles.startBtn, { opacity: pressed ? 0.88 : 1, backgroundColor: C.secondary }]}
          onPress={start}
        >
          <Text style={styles.startBtnText}>Start</Text>
        </Pressable>
      </View>
    );
  }

  const current = STEPS[step];

  return (
    <View style={styles.activeContainer}>
      <View style={styles.progressRow}>
        {STEPS.map((s, i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              { backgroundColor: i <= step ? current.color : C.border },
            ]}
          />
        ))}
      </View>

      <View style={[styles.stepIconWrap, { backgroundColor: current.light }]}>
        <Feather name={current.icon} size={32} color={current.color} />
      </View>

      <Text style={[styles.stepCount, { color: current.color }]}>{current.count}</Text>
      <Text style={styles.stepSense}>things you can {current.sense.toLowerCase()}</Text>

      <Text style={styles.stepPrompt}>{current.prompt}</Text>
      <Text style={styles.stepExample}>{current.example}</Text>

      <View style={styles.actionRow}>
        <Pressable
          style={({ pressed }) => [styles.stopBtn, { opacity: pressed ? 0.7 : 1 }]}
          onPress={reset}
        >
          <Text style={styles.stopBtnText}>Stop</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.nextBtn,
            { backgroundColor: current.color, opacity: pressed ? 0.88 : 1 },
          ]}
          onPress={next}
        >
          <Text style={styles.nextBtnText}>
            {step < STEPS.length - 1 ? "Next" : "Finish"}
          </Text>
          <Feather name="arrow-right" size={16} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  idleContainer: { alignItems: "center", gap: 16, paddingVertical: 8 },
  idleTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: C.text,
    textAlign: "center",
  },
  idleBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 300,
  },
  stepsPreview: { width: "100%", gap: 8, marginVertical: 4 },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  previewIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  previewText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.text,
  },
  previewCount: { fontFamily: "Inter_700Bold" },
  startBtn: {
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 40,
    marginTop: 4,
  },
  startBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#fff",
  },
  activeContainer: { alignItems: "center", gap: 14, paddingVertical: 8 },
  progressRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  progressDot: {
    width: 32,
    height: 4,
    borderRadius: 2,
  },
  stepIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCount: {
    fontFamily: "Inter_700Bold",
    fontSize: 48,
  },
  stepSense: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
    color: C.text,
  },
  stepPrompt: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: C.text,
    textAlign: "center",
    maxWidth: 280,
  },
  stepExample: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
    textAlign: "center",
    maxWidth: 280,
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  stopBtn: {
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  stopBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: C.textSecondary,
  },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 28,
  },
  nextBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#fff",
  },
  doneContainer: { alignItems: "center", gap: 16, paddingVertical: 8 },
  doneIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  doneTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: C.text,
  },
  doneBody: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 280,
  },
});
