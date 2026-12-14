"use client";

import { Check, Crown } from "lucide-react";
import { Badge } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { PAID_PLANS, durationLabel, planPerks, type PlanInfo } from "@/lib/plans";
import type { PlanId } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PlanCards({
  current,
  onSelect,
  compact,
}: {
  current: PlanId;
  onSelect: (plan: PlanId) => void;
  compact?: boolean;
}) {
  return (
    <div className={cn("grid gap-3.5", compact ? "grid-cols-1" : "md:grid-cols-2 xl:grid-cols-4 md:gap-5")}>
      {PAID_PLANS.map((plan) => (
        <PlanCard key={plan.id} plan={plan} current={current === plan.id} compact={compact} onSelect={() => onSelect(plan.id)} />
      ))}
    </div>
  );
}

function PlanCard({ plan, current, compact, onSelect }: { plan: PlanInfo; current: boolean; compact?: boolean; onSelect: () => void }) {
  const perDay = (plan.priceInr / Math.max(1, plan.durationDays)).toFixed(1).replace(/\.0$/, "");
  const perks = planPerks(plan);
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-3xl border bg-surface p-5 transition-colors",
        plan.featured ? "border-accent/60 bg-surface-2" : "border-line",
      )}
    >
      {plan.featured ? (
        <Badge className="absolute -top-3 left-5 bg-accent text-white">
          <Crown className="size-3" /> Popular
        </Badge>
      ) : null}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{plan.name}</h3>
          <p className="mt-0.5 text-[13px] leading-snug text-ink-2">{plan.tagline}</p>
        </div>
        {current ? <Badge tone="ok">Active</Badge> : null}
      </div>
      <p className="mt-4 flex items-baseline gap-1.5">
        <span className="text-4xl font-extrabold tracking-tight">₹{plan.priceInr}</span>
        <span className="text-sm text-ink-2">/ {durationLabel(plan.durationDays)}</span>
      </p>
      <p className="mt-0.5 text-xs text-ink-3">About ₹{perDay} a day</p>
      <ul className={cn("mt-4 space-y-2", compact && "hidden")}>
        {perks.map((perk) => (
          <li key={perk} className="flex items-start gap-2.5 text-[13px] leading-snug text-ink-2">
            <Check className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={3} />
            {perk}
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-5">
        <Button variant={plan.featured ? "primary" : "secondary"} block onClick={onSelect}>
          {current ? "Add more days" : `Get ${plan.name}`}
        </Button>
      </div>
    </div>
  );
}
