"use client";

import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChatMock } from "@/components/marketing/chat-mock";
import { DocScroll } from "@/components/marketing/doc-scroll";
import { GoogleIcon } from "@/components/marketing/google-icon";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import { safeNext } from "@/lib/nav";
import { errorMessage } from "@/lib/utils";
import { GoogleAccountExistsDialog } from "@/components/auth/google-account-exists";
import { linkGuestWithGoogle, signInAsGuest, signInWithGoogle, switchGuestToExistingGoogle } from "@/services/auth";
import { useAuth } from "@/stores/auth";
import { toast } from "@/stores/ui";

function LoginInner() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const status = useAuth((s) => s.status);
  const user = useAuth((s) => s.user);
  const [busy, setBusy] = useState<"google" | "guest" | "">("");
  const [existsOpen, setExistsOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    // Guests can stay on login to switch to Google. Only real accounts skip this page.
    if (user?.isAnonymous) return;
    if (status === "ready") router.replace(next);
    else if (status === "needs-setup") router.replace("/onboarding");
  }, [status, user?.isAnonymous, next, router]);

  const run = async (kind: "google" | "guest") => {
    setBusy(kind);
    try {
      if (kind === "google") {
        if (user?.isAnonymous) {
          const outcome = await linkGuestWithGoogle();
          if (outcome === "already-in-use") {
            setBusy("");
            setExistsOpen(true);
            return;
          }
          if (outcome === "canceled") setBusy("");
        } else {
          const outcome = await signInWithGoogle();
          if (outcome === "canceled") setBusy("");
        }
      } else if (user?.isAnonymous) {
        router.replace(next);
      } else {
        await signInAsGuest();
      }
    } catch (error) {
      setBusy("");
      toast.error(errorMessage(error, "Sign in failed. Please try again."));
    }
  };

  const switchGoogle = async () => {
    setSwitching(true);
    try {
      const outcome = await switchGuestToExistingGoogle();
      if (outcome === "canceled") {
        setSwitching(false);
        return;
      }
      setExistsOpen(false);
    } catch (error) {
      toast.error(errorMessage(error, "Could not sign in with Google. Please try again."));
    } finally {
      setSwitching(false);
      setBusy("");
    }
  };

  const signedIn = status === "loading" && busy !== "";

  return (
    <div className="min-h-dvh bg-bg md:grid md:grid-cols-[1.05fr_1fr]">
      <DocScroll />
      <aside className="relative hidden overflow-hidden border-r border-line bg-bg-deep md:block">
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-10 px-10 pb-36 pt-10">
          <ChatMock />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-10">
          <p className="max-w-md text-3xl leading-tight font-extrabold">Someone who remembers your day.</p>
          <p className="mt-3 max-w-md text-ink-2">Chat in your own language. Pick it up on any device with the same account.</p>
        </div>
      </aside>

      <main className="flex min-h-dvh flex-col px-6 pt-safe pb-safe md:min-h-0 md:items-center md:justify-center">
        <div className="flex flex-1 flex-col justify-center py-10 md:w-full md:max-w-[400px] md:flex-none">
          <Link href="/" aria-label="Nexora home" className="mb-8 block w-fit self-center md:self-start">
            <LogoMark priority className="size-[88px] shadow-[0_18px_50px_-18px_rgba(255,61,127,0.55)] ring-1 ring-white/15 md:size-[76px]" />
          </Link>
          <h1 className="text-center text-[32px] leading-tight font-extrabold tracking-tight md:text-left">Welcome to Nexora</h1>
          <p className="mt-2 text-center text-ink-2 md:text-left">Sign in to chat with profiles who match your vibe.</p>

          <div className="mt-8 space-y-3">
            <button
              onClick={() => run("google")}
              disabled={busy !== "" || status === "unconfigured"}
              className="flex h-[54px] w-full items-center justify-center gap-3 rounded-2xl bg-white text-[15px] font-semibold text-[#1f1f1f] transition-[transform,opacity] active:scale-[0.98] disabled:opacity-60"
            >
              {busy === "google" ? <span className="size-5 animate-spin rounded-full border-2 border-[#1f1f1f]/30 border-t-[#1f1f1f]" /> : <GoogleIcon className="size-5" />}
              Continue with Google
            </button>
            <Button variant="secondary" size="lg" block loading={busy === "guest"} disabled={busy !== "" || status === "unconfigured"} onClick={() => run("guest")}>
              Continue as guest
            </Button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-ink-3">
            Guest accounts stay on this browser. Sign in with Google to keep your chats and plan on every device.
          </p>

          {status === "unconfigured" ? (
            <p className="mt-5 rounded-2xl border border-warn/30 bg-warn/10 p-3.5 text-sm text-warn">
              Firebase keys are missing. Add them to <code>.env.local</code> to enable sign in.
            </p>
          ) : null}
          {signedIn ? <p className="mt-4 text-sm text-ink-2">Signing you in…</p> : null}

          <p className="mt-8 flex items-start gap-2 text-xs leading-relaxed text-ink-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ok" />
            <span>
              For adults only. By continuing you agree to the{" "}
              <Link href="/legal/guidelines" className="text-ink-2 underline underline-offset-2">User guidelines</Link> and{" "}
              <Link href="/legal/privacy" className="text-ink-2 underline underline-offset-2">Privacy policy</Link>.
            </span>
          </p>
        </div>
      </main>
      <GoogleAccountExistsDialog
        open={existsOpen}
        loading={switching}
        onSwitch={switchGoogle}
        onClose={() => setExistsOpen(false)}
      />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
