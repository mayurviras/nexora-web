import { Timestamp, doc, getDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { createRazorpayOrder, verifyRazorpayPayment } from "@/lib/api";
import { db, firebaseAuth } from "@/lib/firebase";
import { dayKey } from "@/lib/utils";
import { getSpicyCustom, planInfo, type OnDemandProduct } from "@/lib/plans";
import type { PlanId } from "@/lib/types";
import { grantOnDemandPack, grantSpicyOnly } from "@/services/plan";
import { activePlanId, adultUsedToday, usageToday, usePlan } from "@/stores/plan";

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
  const used = usageToday(sub);
  const keepOnDemand = q.extended;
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
        usageDay: sub.usageDay || dayKey(),
        totalCount: used.total,
        spicyCount: used.spicy,
        adultDay: sub.usageDay || dayKey(),
        adultCount: adultUsedToday(sub),
        onDemandTotalRemaining: keepOnDemand ? sub.onDemandTotalRemaining : 0,
        onDemandSpicyRemaining: keepOnDemand ? sub.onDemandSpicyRemaining : 0,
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

async function openRazorpay(options: {
  order: { key: string; orderId: string; amount: number; currency: string };
  description: string;
  prefill: { name?: string; email?: string };
  hooks?: { onCheckoutOpen?: () => void; onCheckoutClose?: () => void };
}) {
  return new Promise<{ paymentId: string; orderId: string; signature: string } | "canceled">((resolve, reject) => {
    const instance = new window.Razorpay!({
      key: options.order.key,
      amount: options.order.amount,
      currency: options.order.currency,
      order_id: options.order.orderId,
      name: "Nexora AI",
      description: options.description,
      prefill: { name: options.prefill.name ?? "", email: options.prefill.email ?? "" },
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
    options.hooks?.onCheckoutOpen?.();
    instance.open();
  }).finally(() => options.hooks?.onCheckoutClose?.());
}

export async function purchasePlan(
  plan: PlanId,
  prefill: { name?: string; email?: string },
  hooks: { onCheckoutOpen?: () => void; onCheckoutClose?: () => void } = {},
): Promise<PurchaseOutcome> {
  try {
    await loadCheckout();
    const order = await createRazorpayOrder({ plan, kind: "plan" });
    const info = planInfo(plan);
    const payment = await openRazorpay({
      order,
      description: `${info.name} plan, ${info.durationDays} days`,
      prefill,
      hooks,
    });
    if (payment === "canceled") return { status: "canceled" };

    const pending: Pending = { plan, orderId: payment.orderId, paymentId: payment.paymentId, amount: info.priceInr };
    await verifyRazorpayPayment({
      plan,
      orderId: payment.orderId,
      paymentId: payment.paymentId,
      signature: payment.signature,
      kind: "plan",
    });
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

export async function purchaseOnDemand(
  product: OnDemandProduct,
  prefill: { name?: string; email?: string },
): Promise<PurchaseOutcome> {
  if (activePlanId(usePlan.getState().sub) === "free") {
    return { status: "failed", message: "Extra messages need an active paid plan." };
  }
  if (product.type !== "message_pack") {
    return { status: "failed", message: "This pack cannot be bought here." };
  }
  try {
    await loadCheckout();
    const order = await createRazorpayOrder({
      plan: product.id,
      kind: "on_demand",
      productId: product.id,
      quantity: 1,
    });
    const payment = await openRazorpay({
      order,
      description: `${product.totalMessages} extra messages`,
      prefill,
    });
    if (payment === "canceled") return { status: "canceled" };
    await verifyRazorpayPayment({
      plan: product.id,
      orderId: payment.orderId,
      paymentId: payment.paymentId,
      signature: payment.signature,
      kind: "on_demand",
      quantity: 1,
    });
    const txRef = doc(db(), "payment_transaction", payment.paymentId);
    if (!(await getDoc(txRef)).exists()) {
      await grantOnDemandPack(product.totalMessages ?? 0, product.spicyMessages ?? 0);
      const user = firebaseAuth().currentUser;
      const batch = writeBatch(db());
      batch.set(txRef, {
        userId: user?.uid,
        email: user?.email,
        productId: product.id,
        plan: product.id,
        kind: "on_demand",
        productType: product.type,
        totalMessages: product.totalMessages,
        spicyMessages: product.spicyMessages,
        orderId: payment.orderId,
        paymentId: payment.paymentId,
        platform: "web",
        store: "razorpay",
        type: "on_demand",
        status: "completed",
        amount: product.priceInr,
        currency: "INR",
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    }
    return { status: "success", extended: false, expiresAt: usePlan.getState().sub.expiresAt ?? Date.now() };
  } catch (error) {
    return { status: "failed", message: error instanceof Error ? error.message : "Payment failed." };
  }
}

export async function purchaseSpicyCustom(
  quantity: number,
  prefill: { name?: string; email?: string },
): Promise<PurchaseOutcome> {
  const product = getSpicyCustom();
  if (!product) return { status: "failed", message: "Custom spicy pack is not available." };
  if (activePlanId(usePlan.getState().sub) === "free") {
    return { status: "failed", message: "Extra messages need an active paid plan." };
  }
  const minBuy = product.minBuy ?? 8;
  if (quantity < minBuy) return { status: "failed", message: `Buy at least ${minBuy} spicy messages.` };
  try {
    await loadCheckout();
    const order = await createRazorpayOrder({
      plan: product.id,
      kind: "on_demand",
      productId: product.id,
      quantity,
    });
    const payment = await openRazorpay({
      order,
      description: `${quantity} spicy messages`,
      prefill,
    });
    if (payment === "canceled") return { status: "canceled" };
    await verifyRazorpayPayment({
      plan: product.id,
      orderId: payment.orderId,
      paymentId: payment.paymentId,
      signature: payment.signature,
      kind: "on_demand",
      quantity,
    });
    const txRef = doc(db(), "payment_transaction", payment.paymentId);
    if (!(await getDoc(txRef)).exists()) {
      await grantSpicyOnly(quantity);
      const user = firebaseAuth().currentUser;
      const amount = Math.ceil((product.spicyUnitPrice ?? 0.75) * quantity);
      const batch = writeBatch(db());
      batch.set(txRef, {
        userId: user?.uid,
        email: user?.email,
        productId: product.id,
        plan: product.id,
        kind: "on_demand",
        productType: product.type,
        quantity,
        totalMessages: quantity,
        spicyMessages: quantity,
        orderId: payment.orderId,
        paymentId: payment.paymentId,
        platform: "web",
        store: "razorpay",
        type: "on_demand",
        status: "completed",
        amount,
        currency: "INR",
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    }
    return { status: "success", extended: false, expiresAt: usePlan.getState().sub.expiresAt ?? Date.now() };
  } catch (error) {
    return { status: "failed", message: error instanceof Error ? error.message : "Payment failed." };
  }
}
