import { Timestamp } from "firebase/firestore";
import type { ChatTarget, Subscription } from "@/lib/types";
import { activePlan, activePlanId } from "@/stores/plan";
import { patchChatEntry } from "./chatlist";

/** True when the plan itself has Spicy Chat open for this character (the free plan never does). */
export function planSpicyEnabled(sub: Subscription, characterId: string): boolean {
  if (activePlanId(sub) === "free") return false;
  const limit = activePlan(sub).spicyCharacterLimit;
  if (limit === null) return true;
  return sub.spicyIds.includes(characterId);
}

/**
 * Switches this chat into Spicy Chat. The Node API reads `privet_adult_mode` from the chat list
 * row and passes it to the chat service, so this flag is what makes replies spicy.
 */
export async function writeSpicyOn(target: ChatTarget) {
  await patchChatEntry(
    target.kind,
    target.id,
    {
      privet_adult_mode: true,
      privet_adult_remaining: 0,
      privet_adult_expiry: Timestamp.fromMillis(Date.now() + 3650 * 86_400_000),
    },
    { name: target.name, image: target.image, description: target.description },
  );
}

/** Free accounts cannot run Spicy Chat, so a leftover flag is switched off. */
export async function writeSpicyOff(target: ChatTarget) {
  await patchChatEntry(target.kind, target.id, { privet_adult_mode: false, privet_adult_remaining: 0 }, {
    name: target.name,
    image: target.image,
    description: target.description,
  });
}
