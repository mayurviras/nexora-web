"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DocScroll } from "@/components/marketing/doc-scroll";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Checkbox } from "@/components/ui/switch";
import { Wordmark } from "@/components/ui/logo";
import { LANGUAGES } from "@/lib/languages";
import { ageFromDob, cn, errorMessage } from "@/lib/utils";
import { completeAccountSetup, saveLanguage } from "@/services/auth";
import { useAuth } from "@/stores/auth";
import { toast } from "@/stores/ui";

type Step = "profile" | "language";

export default function OnboardingPage() {
  const router = useRouter();
  const status = useAuth((s) => s.status);
  const user = useAuth((s) => s.user);
  const [step, setStep] = useState<Step>("profile");
  // The profile write flips the account to "ready" before the next step shows; hold the redirect until it does.
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (step !== "profile" || locked) return;
    if (status === "signed-out") router.replace("/login");
    else if (status === "ready") router.replace("/discover");
  }, [status, step, locked, router]);

  return (
    <div className="flex min-h-dvh flex-col items-center bg-bg px-5 pt-safe pb-safe">
      <DocScroll />
      <div className="w-full max-w-[440px] flex-1 py-8 md:py-14">
        <Wordmark />
        <div className="mt-8 flex gap-2" aria-hidden>
          {(["profile", "language"] as Step[]).map((s) => (
            <span key={s} className={cn("h-1 flex-1 rounded-full transition-colors", step === s || step === "language" ? "bg-accent" : "bg-surface-3")} />
          ))}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {step === "profile" ? (
            <motion.div key="profile" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
              <ProfileStep defaultName={user?.displayName ?? ""} onLock={setLocked} onDone={() => setStep("language")} />
            </motion.div>
          ) : (
            <motion.div key="language" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
              <LanguageStep onDone={() => router.replace("/discover")} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function ProfileStep({ defaultName, onDone, onLock }: { defaultName: string; onDone: () => void; onLock: (value: boolean) => void }) {
  const [name, setName] = useState(defaultName);
  const [dob, setDob] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const parsed = dob ? new Date(`${dob}T00:00:00`) : null;
  const age = parsed && !Number.isNaN(parsed.getTime()) ? ageFromDob(parsed) : null;
  const dobError = age !== null && age < 18 ? "You must be 18 or older to use Nexora." : age !== null && age > 110 ? "Check the date." : "";
  const valid = name.trim().length >= 2 && age !== null && !dobError && agree;

  const submit = async () => {
    if (!valid || !parsed) return;
    setBusy(true);
    onLock(true);
    try {
      await completeAccountSetup({ name, dateOfBirth: parsed });
      onDone();
    } catch (error) {
      onLock(false);
      toast.error(errorMessage(error, "Could not save your profile."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="mt-8"
    >
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">Tell us about you</h1>
      <p className="mt-2 text-ink-2">Two quick things before you meet profiles who match your vibe.</p>
      <div className="mt-8 space-y-5">
        <Field label="Your name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="What should they call you?" autoComplete="given-name" maxLength={40} />
        </Field>
        <Field label="Date of birth" hint="Used only to confirm you are 18 or older." error={dobError}>
          <Input type="date" value={dob} max={today} min="1900-01-01" onChange={(e) => setDob(e.target.value)} />
        </Field>
        <Checkbox checked={agree} onChange={setAgree}>
          I am 18 or older and I accept the{" "}
          <Link href="/legal/guidelines" target="_blank" className="text-accent-soft underline underline-offset-2">User guidelines</Link> and{" "}
          <Link href="/legal/privacy" target="_blank" className="text-accent-soft underline underline-offset-2">Privacy policy</Link>.
        </Checkbox>
      </div>
      <Button type="submit" size="lg" block className="mt-8" loading={busy} disabled={!valid}>
        Continue
      </Button>
    </form>
  );
}

function LanguageStep({ onDone }: { onDone: () => void }) {
  const [picked, setPicked] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const language = LANGUAGES.find((l) => l.code === picked);
    if (!language) return onDone();
    setBusy(true);
    try {
      await saveLanguage(language.code, language.name);
    } catch {
      toast.error("Could not save your language. You can change it later in Me.");
    }
    onDone();
  };

  return (
    <div className="mt-8">
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">Pick your language</h1>
      <p className="mt-2 text-ink-2">We show profiles who fit first. You can change this any time.</p>
      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {LANGUAGES.map((language) => {
          const active = picked === language.code;
          return (
            <button
              key={language.code}
              onClick={() => setPicked(language.code)}
              aria-pressed={active}
              className={cn(
                "relative flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left text-sm font-semibold transition-[background,border-color,transform] active:scale-[0.97]",
                active ? "border-accent bg-accent/12" : "border-line bg-surface hover:border-line-strong",
              )}
            >
              <span className="text-lg">{language.flag}</span>
              <span className="flex-1 truncate">{language.name}</span>
              {active ? <Check className="size-4 text-accent" strokeWidth={3} /> : null}
            </button>
          );
        })}
      </div>
      <div className="sticky bottom-0 -mx-5 mt-6 flex gap-3 bg-bg/95 px-5 py-4 backdrop-blur">
        <Button variant="ghost" size="lg" onClick={onDone} disabled={busy}>
          Skip
        </Button>
        <Button size="lg" block loading={busy} disabled={!picked} onClick={save}>
          Continue
        </Button>
      </div>
    </div>
  );
}
