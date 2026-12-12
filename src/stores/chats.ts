import { create } from "zustand";
import type { ChatListItem } from "@/lib/types";

interface ChatsState {
  items: ChatListItem[];
  ready: boolean;
  set(items: ChatListItem[]): void;
  reset(): void;
}

export const useChats = create<ChatsState>((set) => ({
  items: [],
  ready: false,
  set: (items) => set({ items, ready: true }),
  reset: () => set({ items: [], ready: false }),
}));

export function chatKey(isScene: boolean, id: string) {
  return `${isScene ? "s" : "c"}:${id}`;
}
