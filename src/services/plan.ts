import { doc, updateDoc } from "firebase/firestore";
import { db, firebaseAuth } from "@/lib/firebase";
import { dayKey } from "@/lib/utils";
import {
  activePlan,
  activePlanId,
  totalRemaining,
  usageToday,
  usePlan,
} from "@/stores/plan";

export type SpicyUnlock = "enabled" | "already-on" | "needs-plan" | "no-spicy-left";

export type MessageSpendBlock = "none" | "daily-total" | "daily-spicy" | "need-plan";

export interface MessageSpendResult {
  allowed: boolean;
  spicy: boolean;
  block: MessageSpendBlock;
  usedOnDemand: boolean;
  /** Remaining after a successful spend. null means unlimited. */
  totalLeftAfter?: number | null;
  spicyLeftAfter?: number | null;
}

/** Spicy Chat can turn on when the user still has spicy allowance. */
export async function enableSpicy(characterId: string): Promise<SpicyUnlock> {
  const sub = usePlan.getState().sub;
  const info = activePlan(sub);
  if (activePlanId(sub) === "free") return "needs-plan";
  if (!info.isUnlimited) {
    const peek = peekPaidMessage(true);
    if (!peek.allowed) return "no-spicy-left";
  }
  if (sub.spicyIds.includes(characterId)) return "already-on";
  const user = firebaseAuth().currentUser;
  if (!user) return "needs-plan";
  await updateDoc(doc(db(), "users", user.uid), {
    "subscription.spicyCharacterIds": [...sub.spicyIds, characterId],
  });
  return "enabled";
}

export async function disableSpicy(characterId: string): Promise<void> {
  const sub = usePlan.getState().sub;
  if (!sub.spicyIds.includes(characterId)) return;
  const user = firebaseAuth().currentUser;
  if (!user) return;
  await updateDoc(doc(db(), "users", user.uid), {
    "subscription.spicyCharacterIds": sub.spicyIds.filter((id) => id !== characterId),
  }).catch(() => {});
}

export function peekPaidMessage(spicy: boolean): MessageSpendResult {
  const sub = usePlan.getState().sub;
  if (activePlanId(sub) === "free") {
    return { allowed: false, spicy, block: "need-plan", usedOnDemand: false };
  }
  const info = activePlan(sub);
  if (info.isUnlimited) {
    return { allowed: true, spicy, block: "none", usedOnDemand: false };
  }

  const used = usageToday(sub);
  const totalLeft = Math.max(0, (info.dailyTotalMessageLimit ?? 0) - used.total);
  const spicyLeft = Math.max(0, (info.dailySpicyMessageLimit ?? 0) - used.spicy);
  const onDemandTotal = Math.max(0, sub.onDemandTotalRemaining);
  const onDemandSpicy = Math.min(Math.max(0, sub.onDemandSpicyRemaining), onDemandTotal);

  if (spicy) {
    const dailyOk = totalLeft > 0 && spicyLeft > 0;
    const onDemandOk = onDemandTotal > 0 && onDemandSpicy > 0;
    if (!dailyOk && !onDemandOk) {
      return {
        allowed: false,
        spicy: true,
        block: totalLeft <= 0 && onDemandTotal <= 0 ? "daily-total" : "daily-spicy",
        usedOnDemand: false,
      };
    }
    return { allowed: true, spicy: true, block: "none", usedOnDemand: !dailyOk };
  }

  if (totalLeft > 0) return { allowed: true, spicy: false, block: "none", usedOnDemand: false };
  if (onDemandTotal > 0) return { allowed: true, spicy: false, block: "none", usedOnDemand: true };
  return { allowed: false, spicy: false, block: "daily-total", usedOnDemand: false };
}

export function canSendAdult(): boolean {
  return peekPaidMessage(true).allowed;
}

export async function consumePaidMessage(spicy: boolean): Promise<MessageSpendResult> {
  const peek = peekPaidMessage(spicy);
  if (!peek.allowed) return peek;
  const info = activePlan(usePlan.getState().sub);
  if (info.isUnlimited) return peek;

  const user = firebaseAuth().currentUser;
  if (!user) return { ...peek, allowed: false, block: "need-plan" };

  const sub = usePlan.getState().sub;
  const today = dayKey();
  const used = usageToday(sub);
  let totalCount = used.total;
  let spicyCount = used.spicy;
  let onDemandTotal = Math.max(0, sub.onDemandTotalRemaining);
  let onDemandSpicy = Math.min(Math.max(0, sub.onDemandSpicyRemaining), onDemandTotal);

  if (peek.usedOnDemand) {
    onDemandTotal = Math.max(0, onDemandTotal - 1);
    if (spicy) onDemandSpicy = Math.max(0, onDemandSpicy - 1);
    if (onDemandSpicy > onDemandTotal) onDemandSpicy = onDemandTotal;
  } else {
    totalCount += 1;
    if (spicy) spicyCount += 1;
  }

  await updateDoc(doc(db(), "users", user.uid), {
    "subscription.usageDay": today,
    "subscription.totalCount": totalCount,
    "subscription.spicyCount": spicyCount,
    "subscription.adultDay": today,
    "subscription.adultCount": spicyCount,
    "subscription.onDemandTotalRemaining": onDemandTotal,
    "subscription.onDemandSpicyRemaining": onDemandSpicy,
  }).catch(() => {});

  usePlan.getState().set({
    ...sub,
    usageDay: today,
    totalCount,
    spicyCount,
    adultDay: today,
    adultCount: spicyCount,
    onDemandTotalRemaining: onDemandTotal,
    onDemandSpicyRemaining: onDemandSpicy,
  });

  const totalCap = info.dailyTotalMessageLimit;
  const spicyCap = info.dailySpicyMessageLimit;
  const totalLeftAfter =
    totalCap === null ? null : Math.max(0, totalCap - totalCount) + onDemandTotal;
  const spicyLeftAfter =
    spicyCap === null ? null : Math.max(0, spicyCap - spicyCount) + onDemandSpicy;

  return { ...peek, totalLeftAfter, spicyLeftAfter };
}

/** Legacy name used by older send paths. */
export async function consumeAdultMessage(): Promise<void> {
  await consumePaidMessage(true);
}

export async function grantOnDemandPack(totalMessages: number, spicyMessages: number): Promise<void> {
  if (activePlanId(usePlan.getState().sub) === "free") return;
  const user = firebaseAuth().currentUser;
  if (!user) return;
  const sub = usePlan.getState().sub;
  let onDemandTotal = Math.max(0, sub.onDemandTotalRemaining) + totalMessages;
  let onDemandSpicy = Math.max(0, sub.onDemandSpicyRemaining) + spicyMessages;
  if (onDemandSpicy > onDemandTotal) onDemandSpicy = onDemandTotal;
  await updateDoc(doc(db(), "users", user.uid), {
    "subscription.onDemandTotalRemaining": onDemandTotal,
    "subscription.onDemandSpicyRemaining": onDemandSpicy,
  });
}

export async function grantSpicyOnly(quantity: number): Promise<void> {
  if (quantity <= 0) return;
  await grantOnDemandPack(quantity, quantity);
}

export function messagesLeftLabel(): string | null {
  const sub = usePlan.getState().sub;
  if (activePlanId(sub) === "free") return null;
  const left = totalRemaining(sub);
  if (left === null) return "Unlimited today";
  return `${left} messages left today`;
}
