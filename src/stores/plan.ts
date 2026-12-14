import { create } from "zustand";
import type { PlanId, Subscription } from "@/lib/types";
import { normalizePlanId, planInfo, type PlanInfo } from "@/lib/plans";
import { dayKey } from "@/lib/utils";

export const EMPTY_SUBSCRIPTION: Subscription = {
  plan: "free",
  startedAt: null,
  expiresAt: null,
  spicyIds: [],
  usageDay: "",
  totalCount: 0,
  spicyCount: 0,
  adultDay: "",
  adultCount: 0,
  onDemandTotalRemaining: 0,
  onDemandSpicyRemaining: 0,
};

function millis(value: unknown): number | null {
  if (value && typeof (value as { toMillis?: () => number }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (typeof value === "number") return value;
  return null;
}

function asInt(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
  const parsed = parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function parseSubscription(raw: unknown): Subscription {
  if (!raw || typeof raw !== "object") return EMPTY_SUBSCRIPTION;
  const data = raw as Record<string, unknown>;
  const usageDay = String(data.usageDay ?? data.adultDay ?? "");
  const spicyCount = asInt(data.spicyCount, asInt(data.adultCount));
  return {
    plan: normalizePlanId(data.plan),
    startedAt: millis(data.startedAt),
    expiresAt: millis(data.expiresAt),
    spicyIds: Array.isArray(data.spicyCharacterIds) ? data.spicyCharacterIds.map(String) : [],
    usageDay,
    totalCount: asInt(data.totalCount),
    spicyCount,
    adultDay: usageDay,
    adultCount: spicyCount,
    onDemandTotalRemaining: asInt(data.onDemandTotalRemaining),
    onDemandSpicyRemaining: asInt(data.onDemandSpicyRemaining),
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

export function usageToday(sub: Subscription): { total: number; spicy: number } {
  const today = dayKey();
  if (sub.usageDay === today || sub.adultDay === today) {
    const spicy = sub.spicyCount || sub.adultCount || 0;
    const total = sub.totalCount > 0 ? sub.totalCount : spicy;
    return { total, spicy };
  }
  return { total: 0, spicy: 0 };
}

export function adultUsedToday(sub: Subscription): number {
  return usageToday(sub).spicy;
}

export function adultRemaining(sub: Subscription): number | null {
  const limit = activePlan(sub).dailySpicyMessageLimit;
  if (limit === null) return null;
  return Math.max(0, limit - adultUsedToday(sub));
}

export function totalRemaining(sub: Subscription): number | null {
  const limit = activePlan(sub).dailyTotalMessageLimit;
  if (limit === null) return null;
  return Math.max(0, limit - usageToday(sub).total);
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

export { PLANS } from "@/lib/plans";
