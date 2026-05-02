import React from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Linking,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { useLanguage } from "@/context/LanguageContext";
import Colors from "@/constants/colors";

const C = Colors.light;

interface CrisisModalProps {
  visible: boolean;
  onClose: () => void;
  onGoToCalm: () => void;
}

async function tryCallNumber(number: string, label: string, t: (k: any) => string) {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  const url = `tel:${number}`;
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) throw new Error("not supported");
    await Linking.openURL(url);
  } catch {
    try {
      await Clipboard.setStringAsync(number);
      Alert.alert(
        t("crisisCallFailedTitle"),
        `${label}: ${number}\n\n${t("crisisCallCopied")}`
      );
    } catch {
      Alert.alert(t("crisisCallFailedTitle"), `${label}: ${number}`);
    }
  }
}

export default function CrisisModal({ visible, onClose, onGoToCalm }: CrisisModalProps) {
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();

  const callCrisisLine = () => {
    const num = language === "ko" ? "1393" : "988";
    const label = language === "ko" ? t("crisisCall988Title") : t("crisisCall988Title");
    tryCallNumber(num, label, t);
  };

  const callEmergency = () => {
    const num = language === "ko" ? "119" : "911";
    tryCallNumber(num, t("crisisCallEmergency"), t);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.grabber} />

          <View style={styles.iconWrap}>
            <Feather name="heart" size={28} color="#fff" />
          </View>

          <Text style={styles.headline}>{t("crisisTitle")}</Text>
          <Text style={styles.body}>{t("crisisBody")}</Text>

          <View style={styles.divider} />

          <Text style={styles.sectionLabel}>{t("crisisImmediateHelp")}</Text>

          <Pressable
            style={({ pressed }) => [styles.emergencyBtn, { opacity: pressed ? 0.88 : 1 }]}
            onPress={callEmergency}
          >
            <Feather name="phone-call" size={20} color="#fff" />
            <Text style={styles.emergencyBtnText}>{t("crisisCallEmergency")}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.crisisBtn, { opacity: pressed ? 0.88 : 1 }]}
            onPress={callCrisisLine}
          >
            <Feather name="phone" size={20} color="#fff" />
            <View>
              <Text style={styles.crisisBtnTitle}>{t("crisisCall988Title")}</Text>
              <Text style={styles.crisisBtnSub}>{t("crisisCall988Sub")}</Text>
            </View>
          </Pressable>

          <Text style={styles.encourage}>{t("crisisEncourage")}</Text>

          {Platform.OS === "web" && (
            <Text style={styles.webNote}>{t("crisisWebNote")}</Text>
          )}

          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [styles.calmBtn, { opacity: pressed ? 0.88 : 1 }]}
              onPress={() => { onGoToCalm(); onClose(); }}
            >
              <Feather name="wind" size={16} color={C.secondary} />
              <Text style={styles.calmBtnText}>{t("crisisGoCalm")}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.7 : 1 }]}
              onPress={onClose}
            >
              <Text style={styles.closeBtnText}>{t("crisisReturn")}</Text>
            </Pressable>
          </View>

          <Text style={styles.disclaimer}>{t("crisisDisclaimer")}</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: C.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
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
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#E8816E",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 16,
  },
  headline: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: C.text,
    textAlign: "center",
    marginBottom: 10,
  },
  body: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 20,
  },
  divider: {
    height: 1,
    backgroundColor: C.border,
    marginBottom: 16,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: C.textSecondary,
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  emergencyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#D0342C",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  emergencyBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#fff",
  },
  crisisBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  crisisBtnTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#fff",
  },
  crisisBtnSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
    marginTop: 1,
  },
  encourage: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 12,
  },
  webNote: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 16,
    marginBottom: 16,
    fontStyle: "italic",
  },
  actions: {
    gap: 10,
    marginBottom: 16,
  },
  calmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: C.greenLight,
    borderRadius: 14,
    paddingVertical: 14,
  },
  calmBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: C.secondary,
  },
  closeBtn: {
    alignItems: "center",
    paddingVertical: 12,
  },
  closeBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: C.textSecondary,
  },
  disclaimer: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 17,
  },
});
