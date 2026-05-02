import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLanguage } from "@/context/LanguageContext";
import Colors from "@/constants/colors";

const C = Colors.light;

interface Props {
  visible: boolean;
  onComplete: (name: string) => Promise<void>;
}

export default function OnboardingModal({ visible, onComplete }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const runComplete = async (resolvedName: string) => {
    if (loading) return;
    setLoading(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    try {
      await onComplete(resolvedName);
    } catch (err) {
      console.warn("onboarding complete failed", err);
      Alert.alert(t("onboardingErrorTitle"), t("onboardingErrorBody"));
    } finally {
      setLoading(false);
    }
  };

  const handleStart = () => runComplete(name.trim());
  const handleSkip = () => runComplete("Friend");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <Modal visible={visible} animationType="fade" transparent={false} statusBarTranslucent>
      <KeyboardAvoidingView
        style={[styles.root, { backgroundColor: C.background }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={[styles.content, { paddingTop: topPad + 40, paddingBottom: botPad + 32 }]}>
          <View style={styles.iconWrap}>
            <View style={styles.iconCircle}>
              <Feather name="heart" size={32} color={C.primary} />
            </View>
          </View>

          <Text style={styles.appName}>MINDBRIDGE</Text>
          <Text style={styles.title}>{t("onboardingTitle")}</Text>
          <Text style={styles.subtitle}>{t("onboardingSubtitle")}</Text>

          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder={t("registerNamePlaceholder")}
            placeholderTextColor={C.textSecondary}
            autoFocus={Platform.OS !== "web"}
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={handleStart}
            editable={!loading}
          />

          <Pressable
            style={({ pressed }) => [
              styles.button,
              { opacity: pressed || loading ? 0.7 : 1 },
            ]}
            onPress={handleStart}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? t("chatSaving") : t("onboardingButton")}
            </Text>
            {!loading && <Feather name="arrow-right" size={18} color="#fff" />}
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.skipBtn, { opacity: pressed || loading ? 0.5 : 1 }]}
            onPress={handleSkip}
            disabled={loading}
          >
            <Text style={styles.skipText}>{t("onboardingSkip")}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrap: {
    marginBottom: 24,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 28,
    backgroundColor: "#E8F4F8",
    alignItems: "center",
    justifyContent: "center",
  },
  appName: {
    fontFamily: "Inter_700Bold",
    fontSize: 13,
    letterSpacing: 4,
    color: C.primary,
    marginBottom: 12,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    color: C.text,
    textAlign: "center",
    marginBottom: 10,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: C.textSecondary,
    textAlign: "center",
    lineHeight: 23,
    marginBottom: 36,
  },
  input: {
    width: "100%",
    backgroundColor: C.card,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontFamily: "Inter_400Regular",
    fontSize: 17,
    color: C.text,
    borderWidth: 1.5,
    borderColor: C.border,
    marginBottom: 16,
    textAlign: "center",
  },
  button: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: C.primary,
    borderRadius: 16,
    paddingVertical: 17,
    marginBottom: 16,
  },
  buttonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: "#fff",
  },
  skipBtn: {
    paddingVertical: 8,
  },
  skipText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: C.textSecondary,
  },
});
