import { arrayUnion, doc, updateDoc } from "firebase/firestore";
import { db, firebaseAuth } from "@/lib/firebase";
import { dayKey } from "@/lib/utils";
import { activePlan, activePlanId, adultUsedToday, usePlan } from "@/stores/plan";

export type SpicyUnlock = "enabled" | "already-on" | "needs-plan" | "no-slots";

/** Reserves one of the plan's spicy character slots for this chat. */
export async function enableSpicy(characterId: string): Promise<SpicyUnlock> {
  const sub = usePlan.getState().sub;
  const info = activePlan(sub);
  if (activePlanId(sub) === "free" || info.spicyCharacterLimit === 0) return "needs-plan";
  if (info.spicyCharacterLimit === null) return "enabled";
  if (sub.spicyIds.includes(characterId)) return "already-on";
  if (sub.spicyIds.length >= info.spicyCharacterLimit) return "no-slots";
  const user = firebaseAuth().currentUser;
  if (!user) return "needs-plan";
  await updateDoc(doc(db(), "users", user.uid), { "subscription.spicyCharacterIds": arrayUnion(characterId) });
  return "enabled";
}

export function canSendAdult(): boolean {
  const sub = usePlan.getState().sub;
  const limit = activePlan(sub).dailyAdultLimit;
  if (limit === null) return true;
  return adultUsedToday(sub) < limit;
}

export async function consumeAdultMessage(): Promise<void> {
  const sub = usePlan.getState().sub;
  if (activePlan(sub).dailyAdultLimit === null) return;
  const user = firebaseAuth().currentUser;
  if (!user) return;
  await updateDoc(doc(db(), "users", user.uid), {
    "subscription.adultDay": dayKey(),
    "subscription.adultCount": adultUsedToday(sub) + 1,
  }).catch(() => {});
}
