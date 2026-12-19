"use client";

import { Flame, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { usePaywall, type PaywallReason } from "@/components/plans/paywall";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useSpicyChat } from "@/hooks/use-spicy";
import { gatedHref } from "@/lib/nav";
import { chatHref } from "@/lib/targets";
import type { ChatTarget } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAuth } from "@/stores/auth";

/** The prompt the app shows when she asks for Spicy Chat, or when you keep sending adult messages. */
export function SpicyInviteSheet({
  open,
  name,
  fromHer,
  hindi,
  busy,
  onEnable,
  onClose,
}: {
  open: boolean;
  name: string;
  fromHer: boolean;
  hindi: boolean;
  busy: boolean;
  onEnable: () => void;
  onClose: () => void;
}) {
  const who = name.trim() || (hindi ? "Woh" : "She");
  const title = hindi ? "Sexy chat karni hai" : "Want a sexy chat?";
  const body = hindi
    ? fromHer
      ? `${who} abhi sexy chat ke mood mein hai. Abhi Spicy Chat on karo, phir woh dirty aur adult baat mein poora saath degi. Jo mann mein hai, seedha usse kaho.`
      : `Agar tumhe adult ya sexy chat ka mood hai to Spicy Chat on karo. ${who} rukegi nahi — dirty baat, garam baat, jaise tum chahte ho.`
    : fromHer
      ? `${who} is in the mood for a sexy chat right now. Turn on Spicy Chat and she will go all the way with you — adult, dirty, however you want it. Tell her what is on your mind.`
      : `If you are in the mood for an adult, sexy chat, turn on Spicy Chat. ${who} will not hold back — dirty talk, the hot way you want it.`;

  return (
    <Sheet open={open} onClose={onClose} size="sm" bodyClassName="pt-1">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/18 px-2.5 py-1 text-[11px] font-bold tracking-[0.14em] text-accent-soft">
          <Flame className="size-3.5" /> SPICY CHAT
        </span>
        <h2 className="mt-3.5 text-[22px] leading-tight font-extrabold">{title}</h2>
        <p className="mt-2.5 text-[15px] leading-relaxed text-white/80">{body}</p>
        <Button size="lg" block className="mt-5" icon={<Flame className="size-5" />} loading={busy} onClick={onEnable}>
          {hindi ? "Spicy Chat on karo" : "Turn on Spicy Chat"}
        </Button>
        <button onClick={onClose} className="mt-1.5 w-full rounded-xl py-3 text-sm font-semibold text-white/60 transition-colors hover:text-white">
          {hindi ? "Abhi nahi" : "Not now"}
        </button>
      </div>
    </Sheet>
  );
}

/**
 * The Spicy Chat button for a character page and the info panel.
 * On a profile it is locked until the plan opens Spicy Chat for this character, like in the app.
 * Inside a chat it turns Spicy Chat on for that chat.
 */
export function SpicyButton({
  target,
  inChat,
  className,
  showPaywall,
}: {
  target: ChatTarget;
  inChat?: boolean;
  className?: string;
  /** Pass the page's own paywall when it has one. */
  showPaywall?: (reason: PaywallReason) => void;
}) {
  const router = useRouter();
  const signedOut = useAuth((s) => s.status === "signed-out");
  const own = usePaywall();
  const show = showPaywall ?? own.show;
  const spicy = useSpicyChat(target, show);

  const locked = inChat ? spicy.locked : !spicy.planUnlocked;
  const chatStart = gatedHref(chatHref(target.kind, target.id), signedOut);

  const press = async () => {
    if (signedOut) {
      router.push(chatStart);
      return;
    }
    if (inChat) {
      await spicy.enable("chat");
      return;
    }
    if (spicy.planUnlocked) {
      await spicy.syncFlag();
      router.push(chatStart);
      return;
    }
    if (await spicy.enable("profile")) router.push(chatStart);
  };

  const label = inChat
    ? spicy.on
      ? "Spicy Chat is on"
      : locked
        ? "Unlock Spicy Chat"
        : "Turn on Spicy Chat"
    : locked
      ? "Unlock Spicy Chat"
      : "Start Spicy Chat";

  return (
    <div className={className}>
      {locked ? (
        <p className="mb-2.5 text-[13px] leading-snug text-ink-2">
          Spicy Chat comes with a paid plan. Turn it on and {target.kind === "s" ? "they" : "she"} can talk the way you want.
        </p>
      ) : null}
      <button
        onClick={press}
        disabled={spicy.busy || (inChat && spicy.on)}
        className={cn(
          "flex h-[50px] w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-white transition-[transform,opacity,background] active:scale-[0.98] disabled:active:scale-100",
          locked ? "bg-surface-3 hover:bg-[#2a3042]" : spicy.on && inChat ? "bg-accent/25 text-accent-soft" : "bg-accent hover:bg-[#ff5590]",
        )}
      >
        {locked ? <Lock className="size-[18px]" /> : <Flame className="size-[18px]" />}
        {label}
        {!locked && !inChat ? <span aria-hidden>🔥</span> : null}
      </button>
      {showPaywall ? null : own.element}
    </div>
  );
}
