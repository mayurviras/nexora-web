"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/stores/auth";
import { signOut } from "@/services/auth";
import { Splash } from "./splash";
import { AppShell } from "./app-shell";

/** Screens inside the app only render for a signed-in, set-up account. */
export function AuthGate({ children }: { children: ReactNode }) {
  const status = useAuth((s) => s.status);
  const error = useAuth((s) => s.error);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "signed-out") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    else if (status === "needs-setup") router.replace("/onboarding");
  }, [status, router, pathname]);

  if (status === "ready") return <AppShell>{children}</AppShell>;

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

  if (status === "error") {
    return (
      <div className="flex h-dvh items-center justify-center bg-bg p-6">
        <div className="max-w-sm text-center">
          <h1 className="text-xl font-bold">Something went wrong</h1>
          <p className="mt-2 text-sm text-ink-2">{error || "We could not load your account."}</p>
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

  return <Splash />;
}
