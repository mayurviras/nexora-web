"use client";

import { useCallback, useState } from "react";
import type { PaywallReason } from "@/components/plans/paywall";
import type { ChatTarget } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { markSpicyJustTurnedOff } from "@/services/chat-signals";
import { disableSpicy, enableSpicy, peekPaidMessage } from "@/services/plan";
import { peekFreeQuota } from "@/services/quota";
import { writeSpicyOff, writeSpicyOn } from "@/services/spicy";
import { chatKey, useChats } from "@/stores/chats";
import { activePlanId, usePlan } from "@/stores/plan";
import { toast } from "@/stores/ui";

export interface SpicyChat {
  on: boolean;
  locked: boolean;
  planUnlocked: boolean;
  busy: boolean;
  enable(source?: "chat" | "profile"): Promise<boolean>;
  disable(options?: { silent?: boolean }): Promise<void>;
  toggle(): Promise<void>;
  syncFlag(): Promise<void>;
}

export function useSpicyChat(target: ChatTarget | null, showPaywall: (reason: PaywallReason) => void): SpicyChat {
  const sub = usePlan((s) => s.sub);
  const flag = useChats((s) =>
    target ? s.items.some((c) => c.characterId === target.id && c.isScene === (target.kind === "s") && c.spicy) : false,
  );
  const [busy, setBusy] = useState(false);
  const paid = activePlanId(sub) !== "free";
  const on = flag;

  const syncFlag = useCallback(async () => {
    if (!target) return;
    // Flag is the source of truth. Nothing to sync from plan slots anymore.
  }, [target]);

  const enable = useCallback(
    async (_source: "chat" | "profile" = "chat") => {
      if (!target || busy) return false;
      setBusy(true);
      try {
        const turnOn = async () => {
          if (!flag) await writeSpicyOn(target);
          toast.success("Every message you send here counts as spicy while this stays on.", "Spicy Chat is on");
          return true;
        };

        if (activePlanId(usePlan.getState().sub) === "free") {
          const quota = await peekFreeQuota(true);
          if (!quota.allowed) {
            showPaywall({ kind: "quota", quota });
            return false;
          }
          return await turnOn();
        }

        const result = await enableSpicy(target.id);
        if (result === "enabled" || result === "already-on") return await turnOn();
        if (result === "no-spicy-left") {
          showPaywall({ kind: "on-demand", spicy: true });
          return false;
        }
        showPaywall({ kind: "spicy-locked" });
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

  const disable = useCallback(async (options?: { silent?: boolean }) => {
    if (!target || busy) return;
    setBusy(true);
    try {
      await writeSpicyOff(target);
      await disableSpicy(target.id);
      markSpicyJustTurnedOff(chatKey(target.kind === "s", target.id));
      if (!options?.silent) {
        toast.info("Back to regular chat. You can turn Spicy Chat on again anytime.", "Spicy Chat is off");
      }
    } catch (error) {
      toast.error(errorMessage(error, "Could not turn off Spicy Chat."));
    } finally {
      setBusy(false);
    }
  }, [target, busy]);

  const toggle = useCallback(async () => {
    if (on) await disable();
    else await enable("chat");
  }, [on, disable, enable]);

  return {
    on,
    locked: false,
    planUnlocked: paid || on,
    busy,
    enable,
    disable,
    toggle,
    syncFlag,
  };
}

export function spicyBlockedReason(spicyOn: boolean): PaywallReason {
  if (!paidPeek(spicyOn)) {
    return spicyOn ? { kind: "on-demand", spicy: true } : { kind: "on-demand", spicy: false };
  }
  return { kind: "on-demand", spicy: spicyOn };
}

function paidPeek(spicy: boolean) {
  return peekPaidMessage(spicy).allowed;
}
