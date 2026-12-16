"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/utils";
import { bootstrapGuestSession, finishGuestProfile, signOut } from "@/services/auth";
import { useAuth } from "@/stores/auth";
import { SoftProfilePrompt } from "./soft-profile-prompt";
import { Splash } from "./splash";
import { AppShell } from "./app-shell";

function isDiscoverPath(pathname: string) {
  return pathname === "/discover" || pathname === "/discover/";
}

/** Screens inside the app only render for a signed-in, set-up account. */
export function AuthGate({ children }: { children: ReactNode }) {
  const status = useAuth((s) => s.status);
  const user = useAuth((s) => s.user);
  const error = useAuth((s) => s.error);
  const router = useRouter();
  const pathname = usePathname();
  const discover = isDiscoverPath(pathname);
  const [bootLabel, setBootLabel] = useState("Getting things ready…");
  const [bootError, setBootError] = useState("");

  useEffect(() => {
    if (status === "signed-out") {
      if (!discover) {
        router.replace(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      setBootError("");
      setBootLabel("Starting as guest…");
      void bootstrapGuestSession(setBootLabel).catch((err) => {
        setBootError(errorMessage(err, "Could not start a guest session."));
      });
      return;
    }

    if (status === "needs-setup") {
      if (user?.isAnonymous) {
        setBootError("");
        setBootLabel("Finishing your guest profile…");
        void finishGuestProfile(setBootLabel).catch((err) => {
          setBootError(errorMessage(err, "Could not finish your guest profile."));
        });
        return;
      }
      router.replace("/onboarding");
    }
  }, [status, user?.isAnonymous, router, pathname, discover]);

  if (status === "ready") {
    return (
      <AppShell>
        {children}
        <SoftProfilePrompt />
      </AppShell>
    );
  }

  if (status === "unconfigured") {
    return (
      <div className="flex h-dvh items-center justify-center bg-bg p-6">
        <div className="max-w-md rounded-3xl border border-line bg-surface p-7">
          <h1 className="text-xl font-bold">Firebase is not set up</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            Add the Firebase web keys to <code className="rounded bg-surface-3 px-1.5 py-0.5">.env.local</code>{" "}
            (see <code className="rounded bg-surface-3 px-1.5 py-0.5">.env.example</code>) and restart the server.
          </p>
        </div>
      </div>
    );
  }

  if (status === "error" || bootError) {
    return (
      <div className="flex h-dvh items-center justify-center bg-bg p-6">
        <div className="max-w-sm text-center">
          <h1 className="text-xl font-bold">Something went wrong</h1>
          <p className="mt-2 text-sm text-ink-2">{bootError || error || "We could not load your account."}</p>
          <div className="mt-5 flex justify-center gap-3">
            <Button onClick={() => window.location.reload()}>Try again</Button>
            <Button variant="secondary" onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <Splash label={discover ? bootLabel : "Getting things ready…"} />;
}
