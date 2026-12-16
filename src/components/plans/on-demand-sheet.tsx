"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { getMessagePacks, getSpicyCustom, type OnDemandProduct } from "@/lib/plans";
import { errorMessage } from "@/lib/utils";
import { purchaseOnDemand, purchaseSpicyCustom } from "@/services/billing";
import { countryCode } from "@/services/region";
import { useAuth } from "@/stores/auth";
import { useIsPaid, usePlan } from "@/stores/plan";
import { toast } from "@/stores/ui";

export function OnDemandSheet({
  open,
  onClose,
  spicy = false,
}: {
  open: boolean;
  onClose: () => void;
  spicy?: boolean;
}) {
  const paid = useIsPaid();
  const sub = usePlan((s) => s.sub);
  const user = useAuth((s) => s.user);
  const packs = getMessagePacks();
  const custom = getSpicyCustom();
  const [busy, setBusy] = useState(false);
  const [qty, setQty] = useState(custom?.minBuy ?? 8);
  const [india, setIndia] = useState(false);

  useEffect(() => {
    countryCode().then((code) => setIndia(code === "IN")).catch(() => setIndia(false));
  }, []);

  const showCustom = Boolean(custom && india);

  const customPrice = useMemo(() => {
    const unit = custom?.spicyUnitPrice ?? 0.75;
    return Math.ceil(unit * qty * 100) / 100;
  }, [custom, qty]);

  const title = spicy ? "Need more spicy messages?" : "Add extra messages";
  const text = spicy
    ? "Your spicy allowance is finished. Extra packs stay with your active plan and unlock after the daily limit."
    : "Extra messages are used after today's plan limit. They stay available while your plan is active.";

  async function buyPack(product: OnDemandProduct) {
    if (!paid) {
      toast.error("Extra messages need an active paid plan.");
      return;
    }
    setBusy(true);
    try {
      const outcome = await purchaseOnDemand(product, {
        name: user?.displayName ?? undefined,
        email: user?.email ?? undefined,
      });
      if (outcome.status === "success") {
        toast.success("Extra messages are ready on your plan.");
        onClose();
      } else if (outcome.status === "failed") {
        toast.error(outcome.message);
      }
    } catch (error) {
      toast.error(errorMessage(error, "Payment failed."));
    } finally {
      setBusy(false);
    }
  }

  async function buyCustom() {
    if (!paid || !custom) return;
    const minBuy = custom.minBuy ?? 8;
    if (qty < minBuy) {
      toast.error(`Buy at least ${minBuy} spicy messages.`);
      return;
    }
    setBusy(true);
    try {
      const outcome = await purchaseSpicyCustom(qty, {
        name: user?.displayName ?? undefined,
        email: user?.email ?? undefined,
      });
      if (outcome.status === "success") {
        toast.success(`${qty} spicy messages added.`);
        onClose();
      } else if (outcome.status === "failed") {
        toast.error(outcome.message);
      }
    } catch (error) {
      toast.error(errorMessage(error, "Payment failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} size="md" bodyClassName="pt-2">
      <div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{text}</p>
        {paid ? (
          <p className="mt-3 text-sm font-semibold text-accent-soft">
            Extra left: {sub.onDemandTotalRemaining} messages · {sub.onDemandSpicyRemaining} spicy
          </p>
        ) : null}

        {showCustom && custom ? (
          <div className="mt-5 rounded-3xl border border-accent/40 bg-surface-2 p-4">
            <p className="text-base font-bold">Spicy messages only</p>
            <p className="mt-1 text-xs text-ink-2">
              ₹{custom.spicyUnitPrice?.toFixed(2)} each · minimum {custom.minBuy ?? 8}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                className="flex size-10 items-center justify-center rounded-xl bg-surface text-lg"
                onClick={() => setQty((value) => Math.max(custom.minBuy ?? 8, value - 1))}
              >
                −
              </button>
              <input
                type="number"
                min={custom.minBuy ?? 8}
                value={qty}
                onChange={(event) => setQty(Math.max(custom.minBuy ?? 8, Number(event.target.value) || 0))}
                className="w-20 rounded-xl border border-line bg-bg px-3 py-2 text-center text-lg font-bold"
              />
              <button
                type="button"
                className="flex size-10 items-center justify-center rounded-xl bg-surface text-lg"
                onClick={() => setQty((value) => value + 1)}
              >
                +
              </button>
              <p className="ml-auto text-2xl font-extrabold">₹{customPrice}</p>
            </div>
            <Button className="mt-4" block disabled={busy} onClick={buyCustom}>
              Buy {qty} spicy messages
            </Button>
          </div>
        ) : null}

        <div className="mt-5 space-y-3">
          {packs.map((pack) => (
            <div key={pack.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="font-bold">
                  {pack.totalMessages} messages · up to {pack.spicyMessages} spicy
                </p>
                <p className="mt-0.5 text-xs text-ink-2">{pack.description}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold">₹{pack.priceInr}</p>
                <Button size="sm" className="mt-2" disabled={busy} onClick={() => buyPack(pack)}>
                  Add
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
