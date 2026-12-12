import { Timestamp, doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { createRazorpayOrder, verifyRazorpayPayment } from "@/lib/api";
import { db, firebaseAuth } from "@/lib/firebase";
import { dayKey } from "@/lib/utils";
import { planInfo } from "@/lib/plans";
import type { PlanId } from "@/lib/types";
import { activePlanId, adultUsedToday, usePlan } from "@/stores/plan";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open(): void; on(event: string, cb: (r: unknown) => void): void };
  }
}

export type PurchaseOutcome =
  | { status: "success"; extended: boolean; expiresAt: number }
  | { status: "canceled" }
  | { status: "failed"; message: string };

const PENDING_KEY = "nexora.pending.payment";

interface Pending {
  plan: PlanId;
  orderId: string;
  paymentId: string;
  amount: number;
}

let scriptPromise: Promise<void> | null = null;

function loadCheckout(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Checkout needs a browser."));
  if (window.Razorpay) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Could not load the payment window. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Same rule as the app: buying the active plan again adds days onto its expiry. */
function quote(plan: PlanId) {
  const sub = usePlan.getState().sub;
  const info = planInfo(plan);
  const now = Date.now();
  const sameActive = activePlanId(sub, now) === plan && sub.expiresAt !== null && sub.expiresAt > now;
  const periodStart = sameActive ? (sub.expiresAt as number) : now;
  const periodEnd = periodStart + info.durationDays * 86_400_000;
  let spicy = [...sub.spicyIds];
  if (info.spicyCharacterLimit !== null && spicy.length > info.spicyCharacterLimit) {
    spicy = spicy.slice(0, info.spicyCharacterLimit);
  }
  return {
    info,
    extended: sameActive,
    startedAt: sameActive ? (sub.startedAt ?? now) : now,
    periodStart,
    periodEnd,
    spicy,
  };
}

/** What the confirm screen shows before the customer pays. */
export function previewPurchase(plan: PlanId) {
  const q = quote(plan);
  return { extended: q.extended, expiresAt: q.periodEnd };
}

async function grant(pending: Pending): Promise<{ extended: boolean; expiresAt: number }> {
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error("Sign in again to finish activating your plan.");
  const txRef = doc(db(), "payment_transaction", pending.paymentId);
  const existing = await getDoc(txRef);
  const sub = usePlan.getState().sub;
  if (existing.exists()) {
    const data = existing.data();
    return { extended: Boolean(data.extended), expiresAt: (data.expiresAt as Timestamp)?.toMillis?.() ?? sub.expiresAt ?? Date.now() };
  }

  const q = quote(pending.plan);
  const priceLabel = `₹${q.info.priceInr}`;
  const batch = writeBatch(db());
  batch.set(
    doc(db(), "users", user.uid),
    {
      subscription: {
        plan: pending.plan,
        planName: q.info.name,
        productId: `razorpay_${pending.plan}`,
        orderId: pending.orderId,
        purchaseToken: pending.paymentId,
        startedAt: Timestamp.fromMillis(q.startedAt),
        expiresAt: Timestamp.fromMillis(q.periodEnd),
        status: "active",
        platform: "web",
        store: "razorpay",
        priceLabel,
        currency: "INR",
        durationDays: q.info.durationDays,
        spicyCharacterIds: q.spicy,
        adultDay: sub.adultDay || dayKey(),
        adultCount: adultUsedToday(sub),
        updatedAt: serverTimestamp(),
      },
    },
    { merge: true },
  );
  batch.set(txRef, {
    userId: user.uid,
    email: user.email,
    productId: `razorpay_${pending.plan}`,
    plan: pending.plan,
    planName: q.info.name,
    orderId: pending.orderId,
    paymentId: pending.paymentId,
    purchaseToken: pending.paymentId,
    platform: "web",
    store: "razorpay",
    type: "one_time",
    status: "completed",
    amount: q.info.priceInr,
    currency: "INR",
    priceLabel,
    durationDays: q.info.durationDays,
    startedAt: Timestamp.fromMillis(q.periodStart),
    expiresAt: Timestamp.fromMillis(q.periodEnd),
    extended: q.extended,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
  return { extended: q.extended, expiresAt: q.periodEnd };
}

function readPending(): Pending | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as Pending) : null;
  } catch {
    return null;
  }
}

function writePending(value: Pending | null) {
  try {
    if (value) localStorage.setItem(PENDING_KEY, JSON.stringify(value));
    else localStorage.removeItem(PENDING_KEY);
  } catch {}
}

/** A verified payment whose plan did not save (tab closed, offline) is saved on the next visit. */
export async function recoverPendingPurchase(): Promise<boolean> {
  const pending = readPending();
  if (!pending || !firebaseAuth().currentUser) return false;
  try {
    await grant(pending);
    writePending(null);
    return true;
  } catch {
    return false;
  }
}

export async function purchasePlan(
  plan: PlanId,
  prefill: { name?: string; email?: string },
  hooks: { onCheckoutOpen?: () => void; onCheckoutClose?: () => void } = {},
): Promise<PurchaseOutcome> {
  try {
    await loadCheckout();
    const order = await createRazorpayOrder(plan);
    const info = planInfo(plan);

    const payment = await new Promise<{ paymentId: string; orderId: string; signature: string } | "canceled">(
      (resolve, reject) => {
        const instance = new window.Razorpay!({
          key: order.key,
          amount: order.amount,
          currency: order.currency,
          order_id: order.orderId,
          name: "Nexora AI",
          description: `${info.name} plan, ${info.durationDays} days`,
          prefill: { name: prefill.name ?? "", email: prefill.email ?? "" },
          theme: { color: "#FF3D7F", backdrop_color: "#05060a" },
          retry: { enabled: true },
          modal: { ondismiss: () => resolve("canceled"), confirm_close: true },
          handler: (response: Record<string, string>) =>
            resolve({
              paymentId: response.razorpay_payment_id,
              orderId: response.razorpay_order_id,
              signature: response.razorpay_signature,
            }),
        });
        instance.on("payment.failed", (event) => {
          const description = (event as { error?: { description?: string } })?.error?.description;
          reject(new Error(description || "The payment did not go through."));
        });
        hooks.onCheckoutOpen?.();
        instance.open();
      },
    ).finally(() => hooks.onCheckoutClose?.());

    if (payment === "canceled") return { status: "canceled" };

    const pending: Pending = { plan, orderId: payment.orderId, paymentId: payment.paymentId, amount: info.priceInr };
    await verifyRazorpayPayment({ plan, orderId: payment.orderId, paymentId: payment.paymentId, signature: payment.signature });
    // Only a verified payment is kept for recovery.
    writePending(pending);
    const result = await grant(pending);
    writePending(null);
    return { status: "success", ...result };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Payment failed.";
    const pending = readPending();
    if (pending) {
      return {
        status: "failed",
        message: `${message} If money left your account, your plan will turn on the next time you open Nexora. Payment id: ${pending.paymentId}.`,
      };
    }
    return { status: "failed", message };
  }
}
