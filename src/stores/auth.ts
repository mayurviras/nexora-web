import { create } from "zustand";
import type { UserProfileDoc } from "@/lib/types";

export type AuthStatus = "loading" | "signed-out" | "needs-setup" | "ready" | "error" | "unconfigured";

export interface SessionUser {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  isAnonymous: boolean;
}

interface AuthState {
  status: AuthStatus;
  user: SessionUser | null;
  profile: UserProfileDoc;
  error: string;
  setUser(user: SessionUser | null): void;
  setProfile(profile: UserProfileDoc, status: AuthStatus): void;
  setStatus(status: AuthStatus, error?: string): void;
}

export const useAuth = create<AuthState>((set) => ({
  status: "loading",
  user: null,
  profile: {},
  error: "",
  setUser: (user) => set({ user }),
  setProfile: (profile, status) => set({ profile, status, error: "" }),
  setStatus: (status, error = "") => set({ status, error }),
}));

export function userFirstName(): string {
  const { profile, user } = useAuth.getState();
  const name = profile.name || user?.displayName || "";
  return name.trim().split(/\s+/)[0] || "there";
}
