import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Alert,
  Platform,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/context/AuthContext";
import { COUNSELORS } from "@/constants/counselors";
import Colors from "@/constants/colors";

const C = Colors.light;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateProfile, signOut } = useAuth();
  const [editingName, setEditingName] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [counselorPickerVisible, setCounselorPickerVisible] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : 0;

  const counselor = COUNSELORS.find((c) => c.id === (user?.defaultCounselorId ?? "calm-listener")) ?? COUNSELORS[0];

  const saveName = async () => {
    if (!displayName.trim()) {
      Alert.alert("Name required", "Please enter a name.");
      return;
    }
    await updateProfile({ displayName: displayName.trim() });
    setEditingName(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleSignOut = () => {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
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
      <Text style={styles.pageTitle}>Profile</Text>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.displayName ?? "?")[0].toUpperCase()}
          </Text>
        </View>
        <View>
          <Text style={styles.profileName}>{user?.displayName}</Text>
          <Text style={styles.profileEmail}>{user?.email}</Text>
        </View>
      </View>

      <Text style={styles.sectionLabel}>ACCOUNT</Text>
      <View style={styles.section}>
        <Pressable
          style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
          onPress={() => { setDisplayName(user?.displayName ?? ""); setEditingName(true); }}
        >
          <Feather name="user" size={18} color={C.primary} style={styles.rowIcon} />
          <View style={styles.rowContent}>
            <Text style={styles.rowLabel}>Display name</Text>
            <Text style={styles.rowValue}>{user?.displayName}</Text>
          </View>
          <Feather name="chevron-right" size={18} color={C.textSecondary} />
        </Pressable>

        <View style={styles.rowDivider} />

        <View style={styles.row}>
          <Feather name="mail" size={18} color={C.primary} style={styles.rowIcon} />
          <View style={styles.rowContent}>
            <Text style={styles.rowLabel}>Email</Text>
            <Text style={styles.rowValue}>{user?.email}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionLabel}>PREFERENCES</Text>
      <View style={styles.section}>
        <Pressable
          style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setCounselorPickerVisible(true); }}
        >
          <View style={[styles.rowIconWrap, { backgroundColor: counselor.lightColor }]}>
            <Feather name={counselor.icon as any} size={16} color={counselor.color} />
          </View>
          <View style={styles.rowContent}>
            <Text style={styles.rowLabel}>Default companion</Text>
            <Text style={styles.rowValue}>{counselor.name}</Text>
          </View>
          <Feather name="chevron-right" size={18} color={C.textSecondary} />
        </Pressable>
      </View>

      <Text style={styles.sectionLabel}>ABOUT APC</Text>
      <View style={styles.section}>
        <View style={styles.disclaimerBox}>
          <Text style={styles.disclaimerTitle}>Important disclaimer</Text>
          <Text style={styles.disclaimerText}>
            APC is an emotional support tool designed to provide a space for reflection and calming exercises.
          </Text>
          <Text style={styles.disclaimerText}>
            APC is <Text style={styles.bold}>not</Text> a therapist, counselor, or medical professional. It cannot diagnose conditions, provide clinical therapy, or replace professional mental health care.
          </Text>
          <Text style={styles.disclaimerText}>
            If you are in crisis, please call <Text style={styles.bold}>988</Text> (Suicide & Crisis Lifeline) or <Text style={styles.bold}>911</Text> for emergencies.
          </Text>
        </View>

        <View style={styles.rowDivider} />

        <View style={styles.row}>
          <Feather name="shield" size={18} color={C.primary} style={styles.rowIcon} />
          <View style={styles.rowContent}>
            <Text style={styles.rowLabel}>Privacy</Text>
            <Text style={styles.rowValue}>Data stored locally on device</Text>
          </View>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [styles.signOutBtn, { opacity: pressed ? 0.85 : 1 }]}
        onPress={handleSignOut}
      >
        <Feather name="log-out" size={18} color="#D0342C" />
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>

      <Text style={styles.version}>APC v1.0 · Emotional support companion</Text>

      <Modal visible={editingName} animationType="slide" transparent onRequestClose={() => setEditingName(false)}>
        <Pressable style={styles.overlay} onPress={() => setEditingName(false)}>
          <View style={[styles.editSheet, { paddingBottom: insets.bottom + 24 }]}>
            <View style={styles.grabber} />
            <Text style={styles.editTitle}>Change display name</Text>
            <TextInput
              style={styles.editInput}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Your name"
              placeholderTextColor={C.textSecondary}
              autoFocus
              maxLength={40}
            />
            <View style={styles.editBtns}>
              <Pressable style={({ pressed }) => [styles.cancelBtn, { opacity: pressed ? 0.7 : 1 }]} onPress={() => setEditingName(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable style={({ pressed }) => [styles.saveBtn, { opacity: pressed ? 0.88 : 1 }]} onPress={saveName}>
                <Text style={styles.saveBtnText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={counselorPickerVisible} animationType="slide" transparent onRequestClose={() => setCounselorPickerVisible(false)}>
        <Pressable style={styles.overlay} onPress={() => setCounselorPickerVisible(false)}>
          <View style={[styles.pickerSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.grabber} />
            <Text style={styles.editTitle}>Default companion</Text>
            {COUNSELORS.map((c) => (
              <Pressable
                key={c.id}
                style={({ pressed }) => [
                  styles.pickerRow,
                  user?.defaultCounselorId === c.id && styles.pickerRowActive,
                  { opacity: pressed ? 0.85 : 1 },
                ]}
                onPress={async () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  await updateProfile({ defaultCounselorId: c.id });
                  setCounselorPickerVisible(false);
                }}
              >
                <View style={[styles.pickerIcon, { backgroundColor: c.lightColor }]}>
                  <Feather name={c.icon as any} size={20} color={c.color} />
                </View>
                <View style={styles.pickerInfo}>
                  <Text style={styles.pickerName}>{c.name}</Text>
                  <Text style={styles.pickerStyle}>{c.style}</Text>
                </View>
                {user?.defaultCounselorId === c.id && <Feather name="check" size={18} color={c.color} />}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: C.background },
  content: { paddingHorizontal: 20 },
  pageTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: C.text,
    marginBottom: 20,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: "#fff",
  },
  profileName: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: C.text,
    marginBottom: 2,
  },
  profileEmail: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: C.textSecondary,
    letterSpacing: 1.2,
    marginBottom: 8,
    marginLeft: 4,
  },
  section: {
    backgroundColor: C.card,
    borderRadius: 16,
    marginBottom: 24,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  rowIcon: { width: 24, textAlign: "center" },
  rowIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  rowContent: { flex: 1 },
  rowLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: C.text,
    marginBottom: 1,
  },
  rowValue: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
  },
  rowDivider: { height: 1, backgroundColor: C.border, marginLeft: 52 },
  disclaimerBox: { padding: 16, gap: 8 },
  disclaimerTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: C.text,
    marginBottom: 4,
  },
  disclaimerText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: C.textSecondary,
    lineHeight: 20,
  },
  bold: { fontFamily: "Inter_600SemiBold", color: C.text },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FDE8E8",
    borderRadius: 16,
    paddingVertical: 14,
    marginBottom: 20,
  },
  signOutText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#D0342C",
  },
  version: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: C.textSecondary,
    textAlign: "center",
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  editSheet: {
    backgroundColor: C.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 16,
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
    marginBottom: 8,
  },
  editTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: C.text,
  },
  editInput: {
    backgroundColor: C.inputBg,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: C.text,
    borderWidth: 1,
    borderColor: C.border,
  },
  editBtns: { flexDirection: "row", gap: 12 },
  cancelBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
  },
  cancelBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: C.textSecondary,
  },
  saveBtn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 14,
    backgroundColor: C.primary,
    alignItems: "center",
  },
  saveBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#fff",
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
  pickerRowActive: { backgroundColor: C.inputBg },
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
