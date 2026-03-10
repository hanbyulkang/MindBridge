import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  defaultCounselorId: string;
}

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const USERS_KEY = "apc_users";
const CURRENT_USER_KEY = "apc_current_user";

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "apc_salt_2025");
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    hash = (hash << 5) - hash + data[i];
    hash |= 0;
  }
  return Math.abs(hash).toString(16);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(CURRENT_USER_KEY);
        if (raw) setUser(JSON.parse(raw));
      } catch {}
      setIsLoading(false);
    })();
  }, []);

  const getUsers = async (): Promise<Record<string, { hash: string; profile: UserProfile }>> => {
    const raw = await AsyncStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : {};
  };

  const saveUsers = async (users: Record<string, { hash: string; profile: UserProfile }>) => {
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    const users = await getUsers();
    const key = email.toLowerCase().trim();
    if (users[key]) throw new Error("An account with this email already exists.");
    const hash = await hashPassword(password);
    const profile: UserProfile = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      email: key,
      displayName: displayName.trim(),
      defaultCounselorId: "calm-listener",
    };
    users[key] = { hash, profile };
    await saveUsers(users);
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
    setUser(profile);
  };

  const signIn = async (email: string, password: string) => {
    const users = await getUsers();
    const key = email.toLowerCase().trim();
    const record = users[key];
    if (!record) throw new Error("No account found with this email.");
    const hash = await hashPassword(password);
    if (hash !== record.hash) throw new Error("Incorrect password. Please try again.");
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(record.profile));
    setUser(record.profile);
  };

  const signOut = async () => {
    await AsyncStorage.removeItem(CURRENT_USER_KEY);
    setUser(null);
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    const users = await getUsers();
    const key = user.email.toLowerCase();
    if (users[key]) {
      users[key].profile = updated;
      await saveUsers(users);
    }
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updated));
    setUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signUp, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
