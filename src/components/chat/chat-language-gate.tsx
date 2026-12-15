"use client";

import { Check } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { LANGUAGES } from "@/lib/languages";
import { cn, errorMessage } from "@/lib/utils";
import { saveLanguage } from "@/services/auth";
import { useAuth } from "@/stores/auth";
import { useCatalog } from "@/stores/catalog";
import { toast } from "@/stores/ui";

/**
 * Before any chat opens, make sure the account has a preferred language —
 * same picker style as onboarding. Covers profiles, scenes, and custom chars.
 */
export function ChatLanguageGate({ children }: { children: ReactNode }) {
  const profileLang = useAuth((s) => s.profile.preferred_language);
  const catalogLang = useCatalog((s) => s.language);
  const setLanguage = useCatalog((s) => s.setLanguage);

  useEffect(() => {
    if (catalogLang.trim() || profileLang?.trim()) return;
    try {
      const code = localStorage.getItem("nexora.language")?.trim();
      if (code) setLanguage(code);
    } catch {}
  }, [catalogLang, profileLang, setLanguage]);

  const hasLanguage = Boolean(profileLang?.trim() || catalogLang.trim());
  if (!hasLanguage) return <LanguagePrompt />;
  return children;
}

function LanguagePrompt() {
  const setLanguage = useCatalog((s) => s.setLanguage);
  const [picked, setPicked] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const language = LANGUAGES.find((l) => l.code === picked);
    if (!language) return;
    setBusy(true);
    try {
      await saveLanguage(language.code, language.name);
      setLanguage(language.code);
    } catch (error) {
      toast.error(errorMessage(error, "Could not save your language. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-bg px-5 pt-safe pb-safe animate-fade-in">
      <div className="mx-auto flex w-full max-w-[440px] min-h-0 flex-1 flex-col py-6 md:py-10">
        <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">
          Which language do you want to chat in?
        </h1>
        <p className="mt-2 text-ink-2">
          Profiles reply in the language you pick. You can change this later in Me.
        </p>

        <div className="mt-6 min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {LANGUAGES.map((language) => {
              const active = picked === language.code;
              return (
                <button
                  key={language.code}
                  type="button"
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
        </div>

        <div className="sticky bottom-0 -mx-5 border-t border-line bg-bg/95 px-5 py-4 backdrop-blur">
          <Button size="lg" block loading={busy} disabled={!picked} onClick={save}>
            Continue to chat
          </Button>
        </div>
      </div>
    </div>
  );
}
