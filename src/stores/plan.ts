import { create } from "zustand";
import type { PlanId, Subscription } from "@/lib/types";
import { PLANS, planInfo, type PlanInfo } from "@/lib/plans";
import { dayKey } from "@/lib/utils";

export const EMPTY_SUBSCRIPTION: Subscription = {
  plan: "free",
  startedAt: null,
  expiresAt: null,
  spicyIds: [],
  adultDay: "",
  adultCount: 0,
};

function millis(value: unknown): number | null {
  if (value && typeof (value as { toMillis?: () => number }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (typeof value === "number") return value;
  return null;
}

export function parseSubscription(raw: unknown): Subscription {
  if (!raw || typeof raw !== "object") return EMPTY_SUBSCRIPTION;
  const data = raw as Record<string, unknown>;
  const plan = String(data.plan ?? "free");
  const known: PlanId = (["startup", "standard", "unlimited"] as const).find((p) => p === plan) ?? "free";
  return {
    plan: known,
    startedAt: millis(data.startedAt),
    expiresAt: millis(data.expiresAt),
    spicyIds: Array.isArray(data.spicyCharacterIds) ? data.spicyCharacterIds.map(String) : [],
    adultDay: String(data.adultDay ?? ""),
    adultCount: typeof data.adultCount === "number" ? data.adultCount : 0,
  };
}

export function activePlanId(sub: Subscription, now = Date.now()): PlanId {
  if (sub.plan === "free") return "free";
  if (!sub.expiresAt || now > sub.expiresAt) return "free";
  return sub.plan;
}

export function activePlan(sub: Subscription, now = Date.now()): PlanInfo {
  return planInfo(activePlanId(sub, now));
}

export function adultUsedToday(sub: Subscription): number {
  return sub.adultDay === dayKey() ? sub.adultCount : 0;
}

export function adultRemaining(sub: Subscription): number | null {
  const limit = activePlan(sub).dailyAdultLimit;
  if (limit === null) return null;
  return Math.max(0, limit - adultUsedToday(sub));
}

interface PlanState {
  sub: Subscription;
  loaded: boolean;
  set(sub: Subscription): void;
  reset(): void;
}

export const usePlan = create<PlanState>((set) => ({
  sub: EMPTY_SUBSCRIPTION,
  loaded: false,
  set: (sub) => set({ sub, loaded: true }),
  reset: () => set({ sub: EMPTY_SUBSCRIPTION, loaded: false }),
}));

export function useActivePlan(): PlanInfo {
  const sub = usePlan((s) => s.sub);
  return activePlan(sub);
}

export function useIsPaid(): boolean {
  const sub = usePlan((s) => s.sub);
  return activePlanId(sub) !== "free";
}

export { PLANS };
