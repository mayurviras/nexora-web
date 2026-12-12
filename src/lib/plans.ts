import type { PlanId } from "./types";

export interface PlanInfo {
  id: PlanId;
  name: string;
  tagline: string;
  durationDays: number;
  /** Daily cap on spicy messages. null means unlimited. */
  dailyAdultLimit: number | null;
  /** Characters that can run in spicy mode. null means every one. */
  spicyCharacterLimit: number | null;
  /** INR. Checkout always uses the amount the server holds for the plan. */
  priceInr: number;
  featured?: boolean;
}

export const PLANS: PlanInfo[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Try Nexora with a daily message allowance.",
    durationDays: 0,
    dailyAdultLimit: 30,
    spicyCharacterLimit: 0,
    priceInr: 0,
  },
  {
    id: "startup",
    name: "Startup",
    tagline: "Two weeks of full access to get started.",
    durationDays: 14,
    dailyAdultLimit: 100,
    spicyCharacterLimit: 10,
    priceInr: 99,
  },
  {
    id: "standard",
    name: "Standard",
    tagline: "A month of chats for regulars.",
    durationDays: 28,
    dailyAdultLimit: 200,
    spicyCharacterLimit: 20,
    priceInr: 199,
  },
  {
    id: "unlimited",
    name: "Unlimited",
    tagline: "No caps on spicy chats. Everything open.",
    durationDays: 28,
    dailyAdultLimit: null,
    spicyCharacterLimit: null,
    priceInr: 299,
    featured: true,
  },
];

export const PAID_PLANS = PLANS.filter((plan) => plan.id !== "free");

export function planInfo(id: PlanId): PlanInfo {
  return PLANS.find((plan) => plan.id === id) ?? PLANS[0];
}

export function planPerks(plan: PlanInfo): string[] {
  const perks = [
    "Unlimited normal messages",
    "Every profile stays open",
    "Chat GIFs and photos play clear",
    "Create your own characters",
  ];
  perks.push(
    plan.spicyCharacterLimit === null
      ? "Spicy mode on every character"
      : `Spicy mode on ${plan.spicyCharacterLimit} characters`,
  );
  perks.push(
    plan.dailyAdultLimit === null
      ? "Unlimited spicy messages"
      : `${plan.dailyAdultLimit} spicy messages a day`,
  );
  perks.push("Works in the app and on the web");
  return perks;
}

export function durationLabel(days: number): string {
  if (days <= 0) return "Always";
  if (days % 28 === 0) return `${days} days`;
  return `${days} days`;
}
