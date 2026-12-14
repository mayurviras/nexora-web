/** Per-chat one-shot signals for the next outgoing message. */

const spicyOffKeys = new Set<string>();

export function markSpicyJustTurnedOff(chatKey: string) {
  spicyOffKeys.add(chatKey);
}

export function consumeSpicyJustTurnedOff(chatKey: string): boolean {
  if (!spicyOffKeys.has(chatKey)) return false;
  spicyOffKeys.delete(chatKey);
  return true;
}

export function peekSpicyJustTurnedOff(chatKey: string): boolean {
  return spicyOffKeys.has(chatKey);
}
