import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Easing,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useLanguage } from "@/context/LanguageContext";
import Colors from "@/constants/colors";

const C = Colors.light;

type Phase = "idle" | "inhale" | "hold" | "exhale" | "done";

const PHASE_DEFS: { phase: Exclude<Phase, "idle" | "done">; duration: number }[] = [
  { phase: "inhale", duration: 4 },
  { phase: "hold", duration: 4 },
  { phase: "exhale", duration: 6 },
];

const CYCLES = 4;

export default function BreathingExercise() {
  const { t } = useLanguage();
  const [status, setStatus] = useState<Phase>("idle");
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.6)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const phaseLabel = (phase: Exclude<Phase, "idle" | "done">) => {
    if (phase === "inhale") return t("breathingPhaseInhale");
    if (phase === "hold") return t("breathingPhaseHold");
    return t("breathingPhaseExhale");
  };

  const clear = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const animatePhase = (ph: Exclude<Phase, "idle" | "done">, dur: number) => {
    Animated.parallel([
      Animated.timing(scale, {
        toValue: ph === "inhale" ? 1.5 : ph === "hold" ? 1.5 : 1,
        duration: dur * 1000,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: false,
      }),
      Animated.timing(opacity, {
        toValue: ph === "inhale" ? 1 : ph === "hold" ? 0.9 : 0.5,
        duration: dur * 1000,
        useNativeDriver: false,
      }),
    ]).start();
  };

  useEffect(() => {
    if (status === "idle" || status === "done") return;
    const ph = PHASE_DEFS[phaseIdx];
    setCountdown(ph.duration);
    animatePhase(ph.phase, ph.duration);

    intervalRef.current = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    timerRef.current = setTimeout(() => {
      clear();
      const nextIdx = phaseIdx + 1;
      if (nextIdx < PHASE_DEFS.length) {
        setPhaseIdx(nextIdx);
      } else {
        const nextCycle = cycle + 1;
        if (nextCycle < CYCLES) {
          setCycle(nextCycle);
          setPhaseIdx(0);
        } else {
          setStatus("done");
          Animated.timing(scale, { toValue: 1, duration: 600, useNativeDriver: false }).start();
          Animated.timing(opacity, { toValue: 0.6, duration: 600, useNativeDriver: false }).start();
        }
      }
    }, ph.duration * 1000);

    return () => clear();
  }, [status, phaseIdx, cycle]);

  const start = () => {
    scale.setValue(1);
    opacity.setValue(0.6);
    setPhaseIdx(0);
    setCycle(0);
    setStatus("inhale");
  };

  const reset = () => {
    clear();
    scale.setValue(1);
    opacity.setValue(0.6);
    setStatus("idle");
    setPhaseIdx(0);
    setCycle(0);
  };

  const currentPhase = PHASE_DEFS[phaseIdx];
  const isActive = status !== "idle" && status !== "done";

  return (
    <View style={styles.container}>
      <View style={styles.circleWrap}>
        <Animated.View
          style={[
            styles.circle,
            { transform: [{ scale }], opacity },
          ]}
        />
        <View style={styles.circleInner}>
          {isActive && (
            <>
              <Text style={styles.phaseLabel}>{phaseLabel(currentPhase.phase)}</Text>
              <Text style={styles.countdown}>{countdown}</Text>
            </>
          )}
          {status === "idle" && <Feather name="wind" size={32} color={C.primary} />}
          {status === "done" && <Feather name="check" size={32} color={C.secondary} />}
        </View>
      </View>

      {isActive && (
        <Text style={styles.cycleText}>
          {t("breathingCycleLabel")} {cycle + 1} {t("breathingCycleOf")} {CYCLES}
        </Text>
      )}
      {status === "done" && (
        <Text style={styles.doneText}>{t("breathingDoneText")}</Text>
      )}
      {status === "idle" && (
        <Text style={styles.idleText}>{t("breathingIdleText")}</Text>
      )}

      <View style={styles.btns}>
        {(status === "idle" || status === "done") && (
          <Pressable
            style={({ pressed }) => [styles.startBtn, { opacity: pressed ? 0.88 : 1 }]}
            onPress={start}
          >
            <Text style={styles.startBtnText}>
              {status === "done" ? t("breathingAgain") : t("breathingBegin")}
            </Text>
          </Pressable>
        )}
        {isActive && (
          <Pressable
            style={({ pressed }) => [styles.stopBtn, { opacity: pressed ? 0.7 : 1 }]}
            onPress={reset}
          >
            <Text style={styles.stopBtnText}>{t("breathingStop")}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: 16, paddingVertical: 8 },
  circleWrap: {
    width: 180,
    height: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  circle: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: C.primary,
  },
  circleInner: {
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  phaseLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: "#fff",
    marginBottom: 4,
  },
  countdown: {
    fontFamily: "Inter_700Bold",
    fontSize: 36,
    color: "#fff",
  },
  cycleText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: C.textSecondary,
  },
  doneText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    textAlign: "center",
    maxWidth: 260,
  },
  idleText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    textAlign: "center",
  },
  btns: { flexDirection: "row", gap: 12 },
  startBtn: {
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 36,
  },
  startBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#fff",
  },
  stopBtn: {
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: C.border,
  },
  stopBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: C.textSecondary,
  },
});
