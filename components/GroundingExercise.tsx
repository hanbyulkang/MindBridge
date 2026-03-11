import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLanguage } from "@/context/LanguageContext";
import Colors from "@/constants/colors";

const C = Colors.light;

type StepDef = {
  count: number;
  icon: "eye" | "move" | "headphones" | "feather" | "coffee";
  color: string;
  light: string;
  senseKey: "groundingSee" | "groundingTouch" | "groundingHear" | "groundingSmell" | "groundingTaste";
  promptKey: "groundingSeeSub" | "groundingTouchSub" | "groundingHearSub" | "groundingSmellSub" | "groundingTasteSub";
  exampleKey: "groundingSeeExample" | "groundingTouchExample" | "groundingHearExample" | "groundingSmellExample" | "groundingTasteExample";
};

const STEP_DEFS: StepDef[] = [
  { count: 5, icon: "eye", color: "#5B9FD4", light: "#E8F4F8", senseKey: "groundingSee", promptKey: "groundingSeeSub", exampleKey: "groundingSeeExample" },
  { count: 4, icon: "move", color: "#72B58A", light: "#E8F5EC", senseKey: "groundingTouch", promptKey: "groundingTouchSub", exampleKey: "groundingTouchExample" },
  { count: 3, icon: "headphones", color: "#9485C2", light: "#F0EDF8", senseKey: "groundingHear", promptKey: "groundingHearSub", exampleKey: "groundingHearExample" },
  { count: 2, icon: "feather", color: "#E8816E", light: "#FDF0EE", senseKey: "groundingSmell", promptKey: "groundingSmellSub", exampleKey: "groundingSmellExample" },
  { count: 1, icon: "coffee", color: "#B08BBD", light: "#F4EEF7", senseKey: "groundingTaste", promptKey: "groundingTasteSub", exampleKey: "groundingTasteExample" },
];

export default function GroundingExercise() {
  const { t } = useLanguage();
  const [step, setStep] = useState(-1);
  const [done, setDone] = useState(false);

  const start = () => { setStep(0); setDone(false); };
  const reset = () => { setStep(-1); setDone(false); };

  const next = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step < STEP_DEFS.length - 1) setStep((s) => s + 1);
    else setDone(true);
  };

  if (done) {
    return (
      <View style={styles.doneContainer}>
        <View style={[styles.doneIcon, { backgroundColor: "#E8F5EC" }]}>
          <Feather name="check-circle" size={32} color={C.secondary} />
        </View>
        <Text style={styles.doneTitle}>{t("groundingDoneTitle")}</Text>
        <Text style={styles.doneBody}>{t("groundingDoneBody")}</Text>
        <Pressable
          style={({ pressed }) => [styles.startBtn, { opacity: pressed ? 0.88 : 1, backgroundColor: C.secondary }]}
          onPress={reset}
        >
          <Text style={styles.startBtnText}>{t("groundingGoAgain")}</Text>
        </Pressable>
      </View>
    );
  }

  if (step === -1) {
    return (
      <View style={styles.idleContainer}>
        <Text style={styles.idleTitle}>{t("groundingTitle")}</Text>
        <Text style={styles.idleBody}>{t("groundingIntro")}</Text>
        <View style={styles.stepsPreview}>
          {STEP_DEFS.map((s) => (
            <View key={s.senseKey} style={styles.previewRow}>
              <View style={[styles.previewIcon, { backgroundColor: s.light }]}>
                <Feather name={s.icon} size={14} color={s.color} />
              </View>
              <Text style={styles.previewText}>
                <Text style={[styles.previewCount, { color: s.color }]}>{s.count} </Text>
                {t(s.senseKey).toLowerCase()} — {t("groundingThingsYouCan")}
              </Text>
            </View>
          ))}
        </View>
        <Pressable
          style={({ pressed }) => [styles.startBtn, { opacity: pressed ? 0.88 : 1, backgroundColor: C.secondary }]}
          onPress={start}
        >
          <Text style={styles.startBtnText}>{t("groundingStart")}</Text>
        </Pressable>
      </View>
    );
  }

  const current = STEP_DEFS[step];

  return (
    <View style={styles.activeContainer}>
      <View style={styles.progressRow}>
        {STEP_DEFS.map((s, i) => (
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
      <Text style={styles.stepSense}>{t(current.senseKey)}</Text>

      <Text style={styles.stepPrompt}>{t(current.promptKey)}</Text>
      <Text style={styles.stepExample}>{t(current.exampleKey)}</Text>

      <View style={styles.actionRow}>
        <Pressable
          style={({ pressed }) => [styles.stopBtn, { opacity: pressed ? 0.7 : 1 }]}
          onPress={reset}
        >
          <Text style={styles.stopBtnText}>{t("groundingStop")}</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.nextBtn,
            { backgroundColor: current.color, opacity: pressed ? 0.88 : 1 },
          ]}
          onPress={next}
        >
          <Text style={styles.nextBtnText}>
            {step < STEP_DEFS.length - 1 ? t("groundingNext") : t("groundingFinish")}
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
    flex: 1,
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
