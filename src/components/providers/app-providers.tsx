"use client";

import { onAuthStateChanged } from "firebase/auth";
import { useEffect, type ReactNode } from "react";
import { isFirebaseConfigured } from "@/lib/config";
import { firebaseAuth } from "@/lib/firebase";
import { finishRedirectSignIn } from "@/services/auth";
import { useAuth } from "@/stores/auth";
import { useCatalog } from "@/stores/catalog";
import { useThreads } from "@/stores/threads";
import { startUserSync, stopUserSync } from "@/stores/user-sync";
import { ToastHost } from "@/components/ui/toast-host";

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (!isFirebaseConfigured) {
      useAuth.getState().setStatus("unconfigured");
      return;
    }
    finishRedirectSignIn();
    const stopAuth = onAuthStateChanged(firebaseAuth(), (user) => {
      const auth = useAuth.getState();
      if (!user) {
        stopUserSync();
        useThreads.setState({ threads: {} });
        useCatalog.getState().setCustoms([]);
        useCatalog.getState().setLanguage("");
        auth.setUser(null);
        auth.setProfile({}, "signed-out");
        return;
      }
      auth.setUser({
        uid: user.uid,
        displayName: user.displayName ?? "",
        email: user.email ?? "",
        photoURL: user.photoURL ?? "",
        isAnonymous: user.isAnonymous,
      });
      if (auth.status !== "ready") auth.setStatus("loading");
      startUserSync(user.uid);
    });
    return () => {
      stopAuth();
      stopUserSync();
    };
  }, []);

  return (
    <>
      {children}
      <ToastHost />
    </>
  );
}
