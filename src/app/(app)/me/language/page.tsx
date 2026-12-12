"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Page } from "@/components/layout/page";
import { LANGUAGES } from "@/lib/languages";
import { cn, errorMessage } from "@/lib/utils";
import { saveLanguage } from "@/services/auth";
import { useAuth } from "@/stores/auth";
import { useCatalog } from "@/stores/catalog";
import { toast } from "@/stores/ui";

export default function LanguagePage() {
  const current = useAuth((s) => s.profile.preferred_language) ?? "";
  const setLanguage = useCatalog((s) => s.setLanguage);
  const [saving, setSaving] = useState("");

  const choose = async (code: string, name: string) => {
    if (code === current || saving) return;
    setSaving(code);
    try {
      await saveLanguage(code, name);
      setLanguage(code);
      toast.success(`Language set to ${name}.`);
    } catch (error) {
      toast.error(errorMessage(error, "Could not save the language."));
    } finally {
      setSaving("");
    }
  };

  return (
    <Page title="Language" subtitle="Characters that fit your language show first" back="/me" enter="push" width="max-w-2xl">
      <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {LANGUAGES.map((language) => {
          const active = current === language.code;
          return (
            <button
              key={language.code}
              onClick={() => choose(language.code, language.name)}
              aria-pressed={active}
              className={cn(
                "flex items-center gap-2.5 rounded-2xl border px-3.5 py-3.5 text-left text-sm font-semibold transition-[background,border-color,transform] active:scale-[0.97]",
                active ? "border-accent bg-accent/12" : "border-line bg-surface hover:border-line-strong",
                saving === language.code && "opacity-60",
              )}
            >
              <span className="text-lg">{language.flag}</span>
              <span className="flex-1 truncate">{language.name}</span>
              {active ? <Check className="size-4 text-accent" strokeWidth={3} /> : null}
            </button>
          );
        })}
      </div>
    </Page>
  );
}
