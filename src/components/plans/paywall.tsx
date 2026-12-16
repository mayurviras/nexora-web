"use client";

import { ChevronRight, Crown, Flame, Image as ImageIcon, MessageCircle, Sparkles } from "lucide-react";
import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/chip";
import { Sheet } from "@/components/ui/sheet";
import { PAID_PLANS, durationLabel } from "@/lib/plans";
import type { PlanId } from "@/lib/types";
import type { QuotaResult } from "@/services/quota";
import { activePlan, useIsPaid, usePlan } from "@/stores/plan";
import { OnDemandSheet } from "./on-demand-sheet";
import { usePurchase } from "./purchase";

export type PaywallReason =
  | { kind: "quota"; quota: QuotaResult }
  | { kind: "adult-limit" }
  | { kind: "on-demand"; spicy?: boolean }
  | { kind: "spicy-locked" }
  | { kind: "no-slots" }
  | { kind: "create" }
  | { kind: "media" }
  | { kind: "generic" };

interface Copy {
  icon: ReactNode;
  title: string;
  text: string;
}

function copyFor(reason: PaywallReason): Copy {
  switch (reason.kind) {
    case "quota": {
      const q = reason.quota;
      const icon = <MessageCircle className="size-7" />;
      if (q.block === "spicy")
        return {
          icon: <Flame className="size-7" />,
          title: "Free spicy messages are over",
          text: "Your free spicy messages for today are used. Pick a paid plan for more Spicy Chat.",
        };
      if (q.block === "period")
        return { icon, title: "Free messages are over", text: "You have used the free messages for this period. A plan lets you keep chatting right now." };
      if (q.block === "unavailable")
        return { icon, title: "Could not check your free messages", text: "Check your connection and try again. A plan skips the daily limit." };
      return {
        icon,
        title: "Today's free messages are used",
        text: q.tomorrowLimit
          ? `You get ${q.tomorrowLimit} free messages tomorrow. Or pick a plan and keep going now.`
          : "Free messages renew tomorrow. A plan lets you keep chatting now.",
      };
    }
    case "adult-limit":
    case "on-demand": {
      const spicy = reason.kind === "on-demand" ? Boolean(reason.spicy) : true;
      const plan = activePlan(usePlan.getState().sub);
      return {
        icon: <Flame className="size-7" />,
        title: spicy ? "Spicy messages are used up" : "Daily messages are used up",
        text: spicy
          ? `Your spicy allowance on ${plan.name} is finished. Add extra messages to keep Spicy Chat going.`
          : `Today's messages on ${plan.name} are finished. Add extra messages to keep chatting until your plan ends.`,
      };
    }
    case "spicy-locked":
      return {
        icon: <Flame className="size-7" />,
        title: "Get more Spicy Chat",
        text: "Your free spicy messages are finished. Any paid plan gives you a daily spicy allowance.",
      };
    case "no-slots":
      return {
        icon: <Flame className="size-7" />,
        title: "Spicy messages are used up",
        text: "Add extra messages or wait for tomorrow's allowance.",
      };
    case "create":
      return { icon: <Sparkles className="size-7" />, title: "Create your own character", text: "Design a character with your own looks, mood and story. Available on every paid plan." };
    case "media":
      return { icon: <ImageIcon className="size-7" />, title: "See photos and GIFs clear", text: "Free accounts see them blurred. Any paid plan shows them in full." };
    default:
      return { icon: <Crown className="size-7" />, title: "Go Premium", text: "Daily allowances, clear photos, your own characters and Spicy Chat." };
  }
}

/** Short, friendly upsell. Choosing a plan hands over to the purchase sheet. */
export function usePaywall(options: { onDone?: () => void } = {}) {
  const [reason, setReason] = useState<PaywallReason | null>(null);
  const [onDemandOpen, setOnDemandOpen] = useState(false);
  const [onDemandSpicy, setOnDemandSpicy] = useState(false);
  const purchase = usePurchase(options);
  const paid = useIsPaid();
  const close = useCallback(() => setReason(null), []);
  const show = useCallback((next: PaywallReason) => {
    if ((next.kind === "adult-limit" || next.kind === "on-demand") && paid) {
      setOnDemandSpicy(next.kind === "on-demand" ? Boolean(next.spicy) : true);
      setOnDemandOpen(true);
      return;
    }
    setReason(next);
  }, [paid]);
  const copy = reason ? copyFor(reason) : null;

  const choose = (plan: PlanId) => {
    setReason(null);
    purchase.start(plan);
  };

  const element = (
    <>
      <Sheet open={Boolean(reason)} onClose={close} size="md" bodyClassName="pt-2">
        {copy ? (
          <div>
            <div className="flex flex-col items-center text-center">
              <div className="flex size-16 items-center justify-center rounded-3xl bg-accent/15 text-accent-soft">{copy.icon}</div>
              <h2 className="mt-4 text-xl font-bold">{copy.title}</h2>
              <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">{copy.text}</p>
            </div>
            <div className="mt-6 space-y-2.5">
              {PAID_PLANS.map((plan) => (
                <button
                  key={plan.id}
                  onClick={() => choose(plan.id)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface-2 px-4 py-3.5 text-left transition-[border-color,transform] hover:border-line-strong active:scale-[0.985]"
                  style={plan.featured ? { borderColor: "rgb(255 61 127 / 0.6)" } : undefined}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-[15px] font-bold">
                      {plan.name}
                      {plan.featured ? <Badge>Best value</Badge> : null}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-2">
                      {durationLabel(plan.durationDays)} ·{" "}
                      {plan.isUnlimited
                        ? "unlimited messages"
                        : `${plan.dailyTotalMessageLimit} / day · up to ${plan.dailySpicyMessageLimit} spicy`}
                    </span>
                  </span>
                  <span className="text-lg font-extrabold">₹{plan.priceInr}</span>
                  <ChevronRight className="size-5 text-ink-3" />
                </button>
              ))}
            </div>
            <Link href="/plans" onClick={close} className="mt-4 block py-2 text-center text-sm font-semibold text-accent-soft">
              Compare all plans
            </Link>
          </div>
        ) : null}
      </Sheet>
      <OnDemandSheet open={onDemandOpen} spicy={onDemandSpicy} onClose={() => setOnDemandOpen(false)} />
      {purchase.element}
    </>
  );

  return { show, close, element };
}
