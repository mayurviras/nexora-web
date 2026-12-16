"use client";

import { motion } from "framer-motion";
import { Check, CircleAlert, ShieldCheck } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { GoogleIcon } from "@/components/marketing/google-icon";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { durationLabel, planInfo, planPerks } from "@/lib/plans";
import type { PlanId } from "@/lib/types";
import { errorMessage, formatDate } from "@/lib/utils";
import { GoogleAccountExistsDialog } from "@/components/auth/google-account-exists";
import { linkGuestWithGoogle, switchGuestToExistingGoogle } from "@/services/auth";
import { previewPurchase, purchasePlan } from "@/services/billing";
import { useAuth } from "@/stores/auth";
import { toast } from "@/stores/ui";

type Stage =
  | { name: "idle" }
  | { name: "link-google"; plan: PlanId }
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
  const [linking, setLinking] = useState(false);
  const [existsOpen, setExistsOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const { onDone } = options;

  const start = useCallback((plan: PlanId) => {
    const anonymous = useAuth.getState().user?.isAnonymous === true;
    setStage(anonymous ? { name: "link-google", plan } : { name: "confirm", plan });
  }, []);

  const close = useCallback(() => {
    setStage((current) => (current.name === "paying" || linking ? current : { name: "idle" }));
  }, [linking]);

  const linkGoogle = useCallback(async (plan: PlanId) => {
    setLinking(true);
    try {
      const outcome = await linkGuestWithGoogle();
      if (outcome === "canceled") return;
      if (outcome === "already-in-use") {
        setExistsOpen(true);
        return;
      }
      if (outcome === "redirect") {
        toast.info("Finish signing in with Google in the new window.");
        return;
      }
      setStage({ name: "confirm", plan });
    } catch (error) {
      toast.error(errorMessage(error, "Could not link Google. Please try again."));
    } finally {
      setLinking(false);
    }
  }, []);

  const switchGoogle = useCallback(async (plan: PlanId) => {
    setSwitching(true);
    try {
      const outcome = await switchGuestToExistingGoogle();
      if (outcome === "canceled") return;
      setExistsOpen(false);
      const { user, status } = useAuth.getState();
      if (user && !user.isAnonymous && status === "ready") setStage({ name: "confirm", plan });
      else setStage({ name: "idle" });
    } catch (error) {
      toast.error(errorMessage(error, "Could not sign in with Google. Please try again."));
    } finally {
      setSwitching(false);
    }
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
    <>
    <Sheet
      open={open}
      onClose={close}
      dismissible={stage.name !== "paying" && !linking}
      title={
        stage.name === "link-google"
          ? "Save your plan"
          : stage.name === "confirm" || stage.name === "paying"
            ? "Confirm your plan"
            : undefined
      }
      subtitle={
        stage.name === "link-google"
          ? "Link Google so your purchase stays with you across devices."
          : undefined
      }
      size="md"
      footer={
        stage.name === "link-google" ? (
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={linking}
              onClick={() => linkGoogle(stage.plan)}
              className="flex h-[52px] w-full items-center justify-center gap-3 rounded-2xl bg-white text-[15px] font-semibold text-[#1f1f1f] transition-[transform,opacity] active:scale-[0.98] disabled:opacity-60"
            >
              {linking ? (
                <span className="size-5 animate-spin rounded-full border-2 border-[#1f1f1f]/30 border-t-[#1f1f1f]" />
              ) : (
                <GoogleIcon className="size-5" />
              )}
              Continue with Google
            </button>
            <Button variant="ghost" block disabled={linking} onClick={close}>
              Not now
            </Button>
          </div>
        ) : stage.name === "confirm" || stage.name === "paying" || stage.name === "failed" ? (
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
      {plan && stage.name === "link-google" ? <GuestLinkBody planName={plan.name} /> : null}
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
    <GoogleAccountExistsDialog
      open={existsOpen}
      loading={switching}
      onSwitch={() => {
        if (stage.name === "link-google" || stage.name === "confirm" || stage.name === "failed") switchGoogle(stage.plan);
      }}
      onClose={() => setExistsOpen(false)}
    />
    </>
  );

  return { start, element, busy: stage.name === "paying" || linking || switching };
}

function GuestLinkBody({ planName }: { planName: string }) {
  return (
    <div className="space-y-4 pb-1">
      <div className="rounded-2xl border border-line bg-surface-2 p-4">
        <p className="text-sm font-semibold text-ink">You&apos;re on a guest account</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          Guest login stays on this browser only. To track your <span className="font-semibold text-ink">{planName}</span>{" "}
          plan, keep chats, and use the same account on phone or another device, sign in with Google first.
        </p>
      </div>
      <ul className="space-y-2.5 text-sm text-ink-2">
        <li className="flex items-start gap-2.5">
          <Check className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={3} />
          Your guest chats stay on this account after you link Google
        </li>
        <li className="flex items-start gap-2.5">
          <Check className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={3} />
          Plan status syncs across web and the mobile app
        </li>
        <li className="flex items-start gap-2.5">
          <Check className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={3} />
          Takes a few seconds — then you can pay securely
        </li>
      </ul>
    </div>
  );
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
