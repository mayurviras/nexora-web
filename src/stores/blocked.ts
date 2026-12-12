import { create } from "zustand";
import type { BlockedCharacter } from "@/lib/types";

interface BlockedState {
  list: BlockedCharacter[];
  ids: Set<string>;
  set(list: BlockedCharacter[]): void;
  reset(): void;
}

export const useBlocked = create<BlockedState>((set) => ({
  list: [],
  ids: new Set(),
  set: (list) => set({ list, ids: new Set(list.map((item) => item.characterId)) }),
  reset: () => set({ list: [], ids: new Set() }),
}));
