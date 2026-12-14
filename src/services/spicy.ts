import { Timestamp } from "firebase/firestore";
import type { ChatTarget, Subscription } from "@/lib/types";
import { activePlanId } from "@/stores/plan";
import { patchChatEntry } from "./chatlist";

/** Legacy helper. Spicy is now a per-chat flag, not a plan slot list. */
export function planSpicyEnabled(sub: Subscription, _characterId: string): boolean {
  return activePlanId(sub) !== "free";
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

export async function writeSpicyOff(target: ChatTarget) {
  await patchChatEntry(target.kind, target.id, { privet_adult_mode: false, privet_adult_remaining: 0 }, {
    name: target.name,
    image: target.image,
    description: target.description,
  });
}
