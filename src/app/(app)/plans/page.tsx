"use client";

import { ChevronDown, Crown, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Page } from "@/components/layout/page";
import { OnDemandSheet } from "@/components/plans/on-demand-sheet";
import { PlanCards } from "@/components/plans/plan-cards";
import { usePurchase } from "@/components/plans/purchase";
import { Badge } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { adultRemaining, activePlanId, totalRemaining, usePlan } from "@/stores/plan";
import { daysLeft, formatDate } from "@/lib/utils";
import { planInfo } from "@/lib/plans";

const FAQ = [
  ["Does it renew by itself?", "No. Each plan is a one-time payment for a set number of days. Buy again before it ends and the days are added on top."],
  ["Are spicy messages extra?", "No. Your daily total is the full limit. Spicy messages come out of that same total."],
  ["What are extra message packs?", "If you have an active paid plan, you can buy add-on messages. They are used after today's daily limit and stay available until the plan ends."],
  ["Will it work in the app too?", "Yes. Your plan belongs to your account, so it shows up in the Android and iPhone app after you sign in."],
  ["How do I pay?", "Razorpay opens a secure window with UPI, cards and netbanking. Prices are in Indian rupees."],
];

export default function PlansPage() {
  const router = useRouter();
  const sub = usePlan((s) => s.sub);
  const planId = activePlanId(sub);
  const info = planInfo(planId);
  const purchase = usePurchase({ onDone: () => router.push("/discover") });
  const spicyLeft = adultRemaining(sub);
  const totalLeft = totalRemaining(sub);
  const [onDemandOpen, setOnDemandOpen] = useState(false);

  return (
    <Page title="Premium" back enter="push" width="max-w-5xl" subtitle="One-time plans. No auto-renewal.">
      <section className="mt-2 mb-6 rounded-3xl border border-line bg-surface p-5 md:p-6">
        <div className="flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent-soft">
            <Crown className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold">{planId === "free" ? "You are on the Free plan" : `${info.name} plan`}</h2>
              {planId !== "free" ? <Badge tone="ok">Active</Badge> : null}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">
              {planId === "free"
                ? "Free accounts get a daily message allowance, including spicy messages. Pick a plan for higher limits, clear GIFs, and character creation."
                : `Until ${formatDate(sub.expiresAt)} · ${daysLeft(sub.expiresAt)} days left${
                    totalLeft === null
                      ? " · unlimited messages"
                      : ` · ${totalLeft} messages left today${spicyLeft === null ? "" : ` · ${spicyLeft} spicy left`}`
                  }${
                    sub.onDemandTotalRemaining > 0
                      ? ` · ${sub.onDemandTotalRemaining} extra saved`
                      : ""
                  }`}
            </p>
          </div>
        </div>
      </section>

      <p className="mb-4 text-sm leading-relaxed text-ink-2">
        Daily total is your full message limit. Spicy messages come out of that same total — they are not extra.
      </p>

      <PlanCards current={planId} onSelect={purchase.start} />

      {planId !== "free" ? (
        <section className="mt-8 rounded-3xl border border-accent/30 bg-surface-2 p-5">
          <h2 className="text-lg font-bold">Need more messages today?</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
            Extra packs are used after your daily limit and stay with this plan until it ends.
          </p>
          <Button className="mt-4" variant="secondary" onClick={() => setOnDemandOpen(true)}>
            <Plus className="size-4" />
            Add extra messages
          </Button>
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-bold">Good to know</h2>
        <div className="divide-y divide-line rounded-3xl border border-line bg-surface">
          {FAQ.map(([question, answer]) => (
            <details key={question} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown className="size-5 shrink-0 text-ink-3 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-2">{answer}</p>
            </details>
          ))}
        </div>
      </section>
      {purchase.element}
      <OnDemandSheet open={onDemandOpen} onClose={() => setOnDemandOpen(false)} />
    </Page>
  );
}
