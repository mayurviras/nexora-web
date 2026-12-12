import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";

export interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
  title?: string;
}

interface UIState {
  toasts: ToastItem[];
  push(kind: ToastKind, message: string, title?: string): void;
  dismiss(id: number): void;
}

let seq = 0;

export const useUI = create<UIState>((set, get) => ({
  toasts: [],
  push(kind, message, title) {
    const id = ++seq;
    // One toast at a time keeps the top of the screen clear.
    set({ toasts: [{ id, kind, message, title }] });
    setTimeout(() => get().dismiss(id), kind === "error" ? 5200 : 3200);
  },
  dismiss(id) {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));

export const toast = {
  success: (message: string, title?: string) => useUI.getState().push("success", message, title),
  error: (message: string, title?: string) => useUI.getState().push("error", message, title),
  info: (message: string, title?: string) => useUI.getState().push("info", message, title),
};

/**
 * Sheets and dialogs register here. Only the newest one is visible and
 * interactive, so two overlays never draw on top of each other.
 */
interface OverlayState {
  stack: string[];
  push(id: string): void;
  remove(id: string): void;
}

export const useOverlays = create<OverlayState>((set) => ({
  stack: [],
  push: (id) => set((s) => (s.stack.includes(id) ? s : { stack: [...s.stack, id] })),
  remove: (id) => set((s) => ({ stack: s.stack.filter((item) => item !== id) })),
}));
