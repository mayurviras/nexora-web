import type { PlanId } from "./types";

export interface PlanInfo {
  id: PlanId;
  name: string;
  tagline: string;
  durationDays: number;
  /** Daily total messages. null means unlimited. */
  dailyTotalMessageLimit: number | null;
  /** Daily spicy messages (subset of total). null means unlimited. */
  dailySpicyMessageLimit: number | null;
  isUnlimited: boolean;
  /** INR shown for Razorpay. Store prices come from IAP elsewhere. */
  priceInr: number;
  inAppPurchaseId: string;
  featured?: boolean;
  sortOrder?: number;
  /** @deprecated kept for older UI references */
  dailyAdultLimit: number | null;
  spicyCharacterLimit: number | null;
}

export interface OnDemandProduct {
  id: string;
  type: "message_pack" | "spicy_custom";
  name: string;
  description: string;
  totalMessages?: number;
  spicyMessages?: number;
  priceInr?: number;
  spicyUnitPrice?: number;
  minBuy?: number;
  razorpayOnly?: boolean;
  inAppPurchaseId?: string;
  sortOrder?: number;
}

export const FREE_PLAN: PlanInfo = {
  id: "free",
  name: "Free",
  tagline: "Try Nexora with a daily message allowance.",
  durationDays: 0,
  dailyTotalMessageLimit: null,
  dailySpicyMessageLimit: null,
  isUnlimited: false,
  priceInr: 0,
  inAppPurchaseId: "",
  dailyAdultLimit: null,
  spicyCharacterLimit: 0,
};

export const FALLBACK_PAID: PlanInfo[] = [
  {
    id: "trial",
    name: "Trial",
    tagline: "A short week to try paid chat.",
    durationDays: 7,
    dailyTotalMessageLimit: 50,
    dailySpicyMessageLimit: 25,
    isUnlimited: false,
    priceInr: 49,
    inAppPurchaseId: "",
    featured: false,
    sortOrder: 1,
    dailyAdultLimit: 25,
    spicyCharacterLimit: null,
  },
  {
    id: "startup",
    name: "Startup",
    tagline: "Two weeks of daily allowance.",
    durationDays: 14,
    dailyTotalMessageLimit: 100,
    dailySpicyMessageLimit: 50,
    isUnlimited: false,
    priceInr: 99,
    inAppPurchaseId: "",
    featured: false,
    sortOrder: 2,
    dailyAdultLimit: 50,
    spicyCharacterLimit: null,
  },
  {
    id: "standard",
    name: "Standard",
    tagline: "A full month for regular chats.",
    durationDays: 28,
    dailyTotalMessageLimit: 200,
    dailySpicyMessageLimit: 100,
    isUnlimited: false,
    priceInr: 199,
    inAppPurchaseId: "",
    featured: true,
    sortOrder: 3,
    dailyAdultLimit: 100,
    spicyCharacterLimit: null,
  },
  {
    id: "unlimited",
    name: "Unlimited",
    tagline: "No daily caps for a full month.",
    durationDays: 28,
    dailyTotalMessageLimit: null,
    dailySpicyMessageLimit: null,
    isUnlimited: true,
    priceInr: 499,
    inAppPurchaseId: "",
    featured: false,
    sortOrder: 4,
    dailyAdultLimit: null,
    spicyCharacterLimit: null,
  },
];

export const FALLBACK_ON_DEMAND: OnDemandProduct[] = [
  {
    id: "spicy_custom",
    type: "spicy_custom",
    name: "Spicy messages only",
    description: "Buy only spicy messages. Price is per message.",
    spicyUnitPrice: 0.75,
    minBuy: 8,
    razorpayOnly: true,
    sortOrder: 0,
  },
  {
    id: "addon_50",
    type: "message_pack",
    name: "Extra messages",
    description: "50 extra messages, including up to 30 spicy.",
    totalMessages: 50,
    spicyMessages: 30,
    priceInr: 29,
    sortOrder: 1,
  },
  {
    id: "addon_120",
    type: "message_pack",
    name: "Extra messages",
    description: "120 extra messages, including up to 80 spicy.",
    totalMessages: 120,
    spicyMessages: 80,
    priceInr: 65,
    sortOrder: 2,
  },
  {
    id: "addon_250",
    type: "message_pack",
    name: "Extra messages",
    description: "250 extra messages, including up to 150 spicy.",
    totalMessages: 250,
    spicyMessages: 150,
    priceInr: 120,
    sortOrder: 3,
  },
  {
    id: "addon_500",
    type: "message_pack",
    name: "Extra messages",
    description: "500 extra messages, including up to 300 spicy.",
    totalMessages: 500,
    spicyMessages: 300,
    priceInr: 200,
    sortOrder: 4,
  },
];

let catalogPlans: PlanInfo[] = [FREE_PLAN, ...FALLBACK_PAID];
let catalogOnDemand: OnDemandProduct[] = [...FALLBACK_ON_DEMAND];

export function getPlans(): PlanInfo[] {
  return catalogPlans;
}

export function getPaidPlans(): PlanInfo[] {
  return catalogPlans.filter((plan) => plan.id !== "free");
}

export function getOnDemandProducts(): OnDemandProduct[] {
  return catalogOnDemand;
}

export function getMessagePacks(): OnDemandProduct[] {
  return catalogOnDemand.filter((item) => item.type === "message_pack");
}

export function getSpicyCustom(): OnDemandProduct | undefined {
  return catalogOnDemand.find((item) => item.type === "spicy_custom");
}

/** Mutable export kept for older imports. Prefer getPaidPlans(). */
export let PLANS: PlanInfo[] = catalogPlans;
export let PAID_PLANS: PlanInfo[] = getPaidPlans();

export function setCatalog(plans: PlanInfo[], onDemand: OnDemandProduct[]) {
  catalogPlans = plans.length ? plans : [FREE_PLAN, ...FALLBACK_PAID];
  catalogOnDemand = onDemand.length ? onDemand : [...FALLBACK_ON_DEMAND];
  PLANS = catalogPlans;
  PAID_PLANS = getPaidPlans();
}

export function planInfo(id: PlanId): PlanInfo {
  return catalogPlans.find((plan) => plan.id === id) ?? FREE_PLAN;
}

export function planPerks(plan: PlanInfo): string[] {
  const perks = ["No ads", "Chat GIFs and photos play clear", "Create your own characters"];
  if (plan.isUnlimited || plan.dailyTotalMessageLimit === null) {
    perks.push("Unlimited messages each day");
    perks.push("Unlimited spicy messages");
  } else {
    perks.push(`${plan.dailyTotalMessageLimit} messages / day`);
    perks.push(`Up to ${plan.dailySpicyMessageLimit ?? 0} spicy / day (inside your daily total)`);
  }
  perks.push("Works in the app and on the web");
  return perks;
}

export function durationLabel(days: number): string {
  if (days <= 0) return "Always";
  return `${days} days`;
}

export function normalizePlanId(raw: unknown): PlanId {
  const value = String(raw ?? "free");
  if (value === "trial" || value === "startup" || value === "standard" || value === "unlimited") return value;
  return "free";
}

function asInt(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
  const parsed = parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function asFloat(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = parseFloat(String(value ?? ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseRemotePlans(raw: unknown): PlanInfo[] {
  if (!Array.isArray(raw)) return [];
  const parsed: PlanInfo[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const id = normalizePlanId(row.id);
    if (id === "free") continue;
    const unlimited = row.is_unlimited === true;
    const spicyLimit = unlimited ? null : asInt(row.daily_spicy_message_limit);
    parsed.push({
      id,
      name: String(row.name ?? id),
      tagline: String(row.tagline ?? ""),
      durationDays: asInt(row.total_days) ?? 0,
      dailyTotalMessageLimit: unlimited ? null : asInt(row.daily_total_message_limit),
      dailySpicyMessageLimit: spicyLimit,
      isUnlimited: unlimited,
      priceInr: asInt(row.price) ?? 0,
      inAppPurchaseId: String(row.in_app_purchase_id ?? ""),
      featured: row.featured === true,
      sortOrder: asInt(row.sort_order) ?? 0,
      dailyAdultLimit: spicyLimit,
      spicyCharacterLimit: null,
    });
  }
  parsed.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  return parsed;
}

export function parseRemoteOnDemand(raw: unknown): OnDemandProduct[] {
  if (!Array.isArray(raw)) return [];
  const parsed: OnDemandProduct[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const type = row.type === "spicy_custom" ? "spicy_custom" : "message_pack";
    const id = String(row.id ?? "");
    if (!id) continue;
    parsed.push({
      id,
      type,
      name: String(row.name ?? "Add-on"),
      description: String(row.description ?? ""),
      totalMessages: asInt(row.total_messages) ?? undefined,
      spicyMessages: asInt(row.spicy_messages) ?? undefined,
      priceInr: asInt(row.price) ?? undefined,
      spicyUnitPrice: asFloat(row.spicy_unit_price) ?? undefined,
      minBuy: asInt(row.min_buy) ?? undefined,
      razorpayOnly: row.razorpay_only === true || type === "spicy_custom",
      inAppPurchaseId: String(row.in_app_purchase_id ?? ""),
      sortOrder: asInt(row.sort_order) ?? 0,
    });
  }
  parsed.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  return parsed;
}
