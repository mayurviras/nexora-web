"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { getMessagePacks, type OnDemandProduct } from "@/lib/plans";
import { errorMessage } from "@/lib/utils";
import { purchaseOnDemand } from "@/services/billing";
import { useAuth } from "@/stores/auth";
import { useIsPaid, usePlan } from "@/stores/plan";
import { toast } from "@/stores/ui";

export function OnDemandSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
  /** Kept for call-site compatibility; spicy packs are hidden on web. */
  spicy?: boolean;
}) {
  const paid = useIsPaid();
  const sub = usePlan((s) => s.sub);
  const user = useAuth((s) => s.user);
  const packs = getMessagePacks();
  const [busy, setBusy] = useState(false);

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

  return (
    <Sheet open={open} onClose={onClose} size="md" bodyClassName="pt-2">
      <div>
        <h2 className="text-xl font-bold">Add extra messages</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
          Extra messages are used after today&apos;s plan limit. They stay available while your plan is active.
        </p>
        {paid ? (
          <p className="mt-3 text-sm font-semibold text-accent-soft">
            Extra left: {sub.onDemandTotalRemaining} messages
          </p>
        ) : null}

        <div className="mt-5 space-y-3">
          {packs.map((pack) => (
            <div key={pack.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{pack.totalMessages} messages</p>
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
