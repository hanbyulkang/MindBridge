import React from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Linking,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";

const C = Colors.light;

interface CrisisModalProps {
  visible: boolean;
  onClose: () => void;
  onGoToCalm: () => void;
}

export default function CrisisModal({ visible, onClose, onGoToCalm }: CrisisModalProps) {
  const insets = useSafeAreaInsets();

  const call988 = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Linking.openURL("tel:988");
  };

  const callEmergency = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Linking.openURL("tel:911");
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

          <Text style={styles.headline}>You are not alone</Text>
          <Text style={styles.body}>
            It sounds like you may be going through something very difficult right now. Please know that support is available.
          </Text>

          <View style={styles.divider} />

          <Text style={styles.sectionLabel}>IMMEDIATE HELP</Text>

          <Pressable
            style={({ pressed }) => [styles.emergencyBtn, { opacity: pressed ? 0.88 : 1 }]}
            onPress={callEmergency}
          >
            <Feather name="phone-call" size={20} color="#fff" />
            <Text style={styles.emergencyBtnText}>Call Emergency Services (911)</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.crisisBtn, { opacity: pressed ? 0.88 : 1 }]}
            onPress={call988}
          >
            <Feather name="phone" size={20} color="#fff" />
            <View>
              <Text style={styles.crisisBtnTitle}>Call or Text 988</Text>
              <Text style={styles.crisisBtnSub}>Suicide & Crisis Lifeline (US & Canada)</Text>
            </View>
          </Pressable>

          <Text style={styles.encourage}>
            Please reach out to someone you trust nearby. You deserve care and support.
          </Text>

          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [styles.calmBtn, { opacity: pressed ? 0.88 : 1 }]}
              onPress={() => { onGoToCalm(); onClose(); }}
            >
              <Feather name="wind" size={16} color={C.secondary} />
              <Text style={styles.calmBtnText}>Try a calming exercise</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.7 : 1 }]}
              onPress={onClose}
            >
              <Text style={styles.closeBtnText}>Return to chat</Text>
            </Pressable>
          </View>

          <Text style={styles.disclaimer}>
            APC is not an emergency service. If you are in immediate danger, please call 911.
          </Text>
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
    marginBottom: 20,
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
