import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface UserProfile {
  displayName: string;
  defaultCounselorId: string;
}

interface ProfileContextType {
  user: UserProfile;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const DEFAULT_PROFILE: UserProfile = {
  displayName: "Friend",
  defaultCounselorId: "calm-listener",
};

const PROFILE_KEY = "apc_profile";

const ProfileContext = createContext<ProfileContextType>({
  user: DEFAULT_PROFILE,
  updateProfile: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile>(DEFAULT_PROFILE);

  useEffect(() => {
    AsyncStorage.getItem(PROFILE_KEY).then((raw) => {
      if (raw) {
        try { setUser({ ...DEFAULT_PROFILE, ...JSON.parse(raw) }); } catch {}
      }
    });
  }, []);

  const updateProfile = async (updates: Partial<UserProfile>) => {
    const updated = { ...user, ...updates };
    setUser(updated);
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
  };

  return (
    <ProfileContext.Provider value={{ user, updateProfile }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useAuth() {
  return useContext(ProfileContext);
}
