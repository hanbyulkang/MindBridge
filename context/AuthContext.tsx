import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface UserProfile {
  displayName: string;
  defaultCounselorId: string;
}

interface ProfileContextType {
  user: UserProfile;
  isOnboarded: boolean;
  isLoaded: boolean;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  completeOnboarding: (name: string) => Promise<void>;
}

const DEFAULT_PROFILE: UserProfile = {
  displayName: "Friend",
  defaultCounselorId: "calm-listener",
};

const PROFILE_KEY = "apc_profile";
const ONBOARDED_KEY = "apc_onboarded";

const ProfileContext = createContext<ProfileContextType>({
  user: DEFAULT_PROFILE,
  isOnboarded: true,
  isLoaded: false,
  updateProfile: async () => {},
  completeOnboarding: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile>(DEFAULT_PROFILE);
  const [isOnboarded, setIsOnboarded] = useState(true);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [onboardedFlag, profileRaw] = await Promise.all([
          AsyncStorage.getItem(ONBOARDED_KEY),
          AsyncStorage.getItem(PROFILE_KEY),
        ]);
        if (profileRaw) {
          try {
            const parsed = JSON.parse(profileRaw);
            setUser({ ...DEFAULT_PROFILE, ...parsed });
            const hasCustomName = parsed.displayName && parsed.displayName !== "Friend";
            setIsOnboarded(!!onboardedFlag || !!hasCustomName);
          } catch {
            setIsOnboarded(!!onboardedFlag);
          }
        } else {
          setIsOnboarded(!!onboardedFlag);
        }
      } catch (err) {
        console.warn("profile load failed", err);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  const updateProfile = async (updates: Partial<UserProfile>) => {
    const updated = { ...user, ...updates };
    setUser(updated);
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn("profile save failed", err);
      throw err;
    }
  };

  const completeOnboarding = async (name: string) => {
    const trimmed = name.trim() || "Friend";
    const updated = { ...user, displayName: trimmed };
    setUser(updated);
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
      await AsyncStorage.setItem(ONBOARDED_KEY, "1");
      setIsOnboarded(true);
    } catch (err) {
      console.warn("onboarding save failed", err);
      throw err;
    }
  };

  return (
    <ProfileContext.Provider value={{ user, isOnboarded, isLoaded, updateProfile, completeOnboarding }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useAuth() {
  return useContext(ProfileContext);
}
