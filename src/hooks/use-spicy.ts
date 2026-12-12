"use client";

import { useCallback, useState } from "react";
import type { PaywallReason } from "@/components/plans/paywall";
import type { ChatTarget } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { enableSpicy } from "@/services/plan";
import { planSpicyEnabled, writeSpicyOff, writeSpicyOn } from "@/services/spicy";
import { useChats } from "@/stores/chats";
import { activePlanId, usePlan } from "@/stores/plan";
import { toast } from "@/stores/ui";

export interface SpicyChat {
  /** Spicy Chat is running for this chat. */
  on: boolean;
  /** On the free plan: Spicy Chat is not available until a paid plan. */
  locked: boolean;
  /** The plan has Spicy Chat open for this character (never true on the free plan). */
  planUnlocked: boolean;
  busy: boolean;
  /** Turns Spicy Chat on. It needs a paid plan. Returns true when it is on afterwards. */
  enable(source?: "chat" | "profile"): Promise<boolean>;
  /** Writes the flag the server reads when the plan already covers this character. */
  syncFlag(): Promise<void>;
}

export function useSpicyChat(target: ChatTarget | null, showPaywall: (reason: PaywallReason) => void): SpicyChat {
  const sub = usePlan((s) => s.sub);
  const flag = useChats((s) =>
    target ? s.items.some((c) => c.characterId === target.id && c.isScene === (target.kind === "s") && c.spicy) : false,
  );
  const [busy, setBusy] = useState(false);

  const locked = activePlanId(sub) === "free";
  const planUnlocked = target ? planSpicyEnabled(sub, target.id) : false;
  // Spicy Chat is a paid feature, so a leftover flag means nothing on the free plan.
  const on = !locked && (flag || planUnlocked);

  const syncFlag = useCallback(async () => {
    if (!target) return;
    if (locked) {
      if (flag) await writeSpicyOff(target).catch(() => {});
      return;
    }
    if (flag || !planUnlocked) return;
    await writeSpicyOn(target).catch(() => {});
  }, [target, flag, planUnlocked, locked]);

  const enable = useCallback(
    async (_source: "chat" | "profile" = "chat") => {
      if (!target || busy) return false;
      setBusy(true);
      try {
        const turnOn = async () => {
          if (!flag) await writeSpicyOn(target);
          toast.success("This chat is unlocked. They can talk sexy and adult with you now.", "Spicy Chat is on");
          return true;
        };

        if (activePlanId(usePlan.getState().sub) === "free") {
          showPaywall({ kind: "spicy-locked" });
          return false;
        }

        const result = await enableSpicy(target.id);
        if (result === "enabled" || result === "already-on") return await turnOn();
        showPaywall({ kind: result === "no-slots" ? "no-slots" : "spicy-locked" });
        return false;
      } catch (error) {
        toast.error(errorMessage(error, "Could not turn on Spicy Chat."));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [target, busy, flag, showPaywall],
  );

  return { on, locked, planUnlocked, busy, enable, syncFlag };
}
