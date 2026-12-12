"use client";

import { motion } from "framer-motion";
import { Check, CircleAlert, ShieldCheck } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { durationLabel, planInfo, planPerks } from "@/lib/plans";
import type { PlanId } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { previewPurchase, purchasePlan } from "@/services/billing";
import { useAuth } from "@/stores/auth";

type Stage =
  | { name: "idle" }
  | { name: "confirm"; plan: PlanId }
  | { name: "paying"; plan: PlanId }
  | { name: "success"; plan: PlanId; expiresAt: number; extended: boolean }
  | { name: "failed"; plan: PlanId; message: string };

/**
 * One sheet carries the whole purchase: confirm, pay, result. Content swaps in
 * place so nothing stacks on top of anything else.
 */
export function usePurchase(options: { onDone?: () => void } = {}) {
  const [stage, setStage] = useState<Stage>({ name: "idle" });
  const { onDone } = options;

  const start = useCallback((plan: PlanId) => setStage({ name: "confirm", plan }), []);
  const close = useCallback(() => {
    setStage((current) => (current.name === "paying" ? current : { name: "idle" }));
  }, []);

  const pay = useCallback(async (plan: PlanId) => {
    setStage({ name: "paying", plan });
    const { user, profile } = useAuth.getState();
    const result = await purchasePlan(plan, { name: profile.name || user?.displayName, email: user?.email });
    if (result.status === "success") setStage({ name: "success", plan, expiresAt: result.expiresAt, extended: result.extended });
    else if (result.status === "canceled") setStage({ name: "confirm", plan });
    else setStage({ name: "failed", plan, message: result.message });
  }, []);

  const open = stage.name !== "idle";
  const plan = open ? planInfo(stage.plan) : null;

  const element: ReactNode = (
    <Sheet
      open={open}
      onClose={close}
      dismissible={stage.name !== "paying"}
      title={stage.name === "confirm" || stage.name === "paying" ? "Confirm your plan" : undefined}
      size="md"
      footer={
        stage.name === "confirm" || stage.name === "paying" || stage.name === "failed" ? (
          <div className="space-y-2.5">
            <Button size="lg" block loading={stage.name === "paying"} onClick={() => pay(stage.plan)}>
              {stage.name === "failed" ? "Try again" : `Pay ₹${plan?.priceInr}`}
            </Button>
            {stage.name !== "paying" ? (
              <Button variant="ghost" block onClick={close}>
                Not now
              </Button>
            ) : (
              <p className="text-center text-xs text-ink-3">Finish the payment in the secure window.</p>
            )}
          </div>
        ) : stage.name === "success" ? (
          <Button
            size="lg"
            block
            onClick={() => {
              close();
              onDone?.();
            }}
          >
            Start chatting
          </Button>
        ) : undefined
      }
    >
      {plan && (stage.name === "confirm" || stage.name === "paying") ? (
        <ConfirmBody planId={plan.id} />
      ) : null}
      {plan && stage.name === "success" ? (
        <div className="flex flex-col items-center px-2 py-6 text-center">
          <motion.div
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 18 }}
            className="flex size-20 items-center justify-center rounded-full bg-ok/15 text-ok"
          >
            <Check className="size-10" strokeWidth={3} />
          </motion.div>
          <h2 className="mt-5 text-2xl font-bold">{stage.extended ? "Plan extended" : `You are on ${plan.name}`}</h2>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-2">
            Active until <span className="font-semibold text-ink">{formatDate(stage.expiresAt)}</span>. Your plan works in the
            app and on the web.
          </p>
        </div>
      ) : null}
      {plan && stage.name === "failed" ? (
        <div className="flex flex-col items-center px-2 py-6 text-center">
          <div className="flex size-20 items-center justify-center rounded-full bg-danger/15 text-danger">
            <CircleAlert className="size-10" />
          </div>
          <h2 className="mt-5 text-xl font-bold">Payment did not finish</h2>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-2">{stage.message}</p>
        </div>
      ) : null}
    </Sheet>
  );

  return { start, element, busy: stage.name === "paying" };
}

function ConfirmBody({ planId }: { planId: PlanId }) {
  const plan = planInfo(planId);
  const preview = previewPurchase(planId);
  return (
    <div className="pb-1">
      <div className="rounded-2xl border border-line bg-surface-2 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-lg font-bold">{plan.name}</p>
            <p className="text-sm text-ink-2">{durationLabel(plan.durationDays)}</p>
          </div>
          <p className="text-3xl font-extrabold">₹{plan.priceInr}</p>
        </div>
        <p className="mt-3 border-t border-line pt-3 text-sm text-ink-2">
          {preview.extended ? "Adds days to your current plan. New end date: " : "Active until "}
          <span className="font-semibold text-ink">{formatDate(preview.expiresAt)}</span>
        </p>
      </div>
      <ul className="mt-4 space-y-2.5">
        {planPerks(plan).map((perk) => (
          <li key={perk} className="flex items-start gap-2.5 text-sm text-ink-2">
            <Check className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={3} />
            {perk}
          </li>
        ))}
      </ul>
      <p className="mt-5 flex items-start gap-2 rounded-xl bg-white/5 p-3 text-xs leading-relaxed text-ink-3">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ok" />
        One-time payment through Razorpay with UPI, cards or netbanking. It does not renew by itself.
      </p>
    </div>
  );
}
