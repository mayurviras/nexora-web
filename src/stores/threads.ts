import { create } from "zustand";
import { getHistory, nextMessageId, resetChat, resetScene, sendChat, sendScene, startScene } from "@/lib/api";
import type { ChatKind, ChatMessage, ChatTarget } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { consumePaidMessage, type MessageSpendResult } from "@/services/plan";
import { consumeFreeQuota, type QuotaResult } from "@/services/quota";
import { useAuth } from "./auth";
import { chatKey } from "./chats";
import { activePlanId, usePlan } from "./plan";
import { toast } from "./ui";

export interface Thread {
  messages: ChatMessage[];
  status: "idle" | "loading" | "ready" | "error";
  error: string;
  typing: boolean;
  hasMore: boolean;
  nextBefore: number | null;
  nextBeforeId: number | null;
  loadingOlder: boolean;
}

export type SendResult =
  | { ok: true }
  | { ok: false; reason: "quota"; quota: QuotaResult }
  | { ok: false; reason: "adult-limit"; spend?: MessageSpendResult }
  | { ok: false; reason: "empty" };

const EMPTY: Thread = {
  messages: [],
  status: "idle",
  error: "",
  typing: false,
  hasMore: false,
  nextBefore: null,
  nextBeforeId: null,
  loadingOlder: false,
};

interface ThreadsState {
  threads: Record<string, Thread>;
  load(kind: ChatKind, id: string, force?: boolean): Promise<void>;
  loadOlder(kind: ChatKind, id: string): Promise<void>;
  /** `prepare` runs just before the message goes out, after it is already on screen. */
  send(target: ChatTarget, text: string, spicy: boolean, prepare?: () => Promise<void>): Promise<SendResult>;
  retry(target: ChatTarget, messageId: string, spicy: boolean): void;
  clear(kind: ChatKind, id: string): Promise<void>;
}

const queues = new Map<string, Promise<void>>();
const loads = new Map<string, Promise<void>>();

export const useThreads = create<ThreadsState>((set, get) => {
  const patch = (key: string, fn: (t: Thread) => Partial<Thread>) =>
    set((state) => {
      const current = state.threads[key] ?? EMPTY;
      return { threads: { ...state.threads, [key]: { ...current, ...fn(current) } } };
    });

  const mapMessage = (key: string, id: string, fn: (m: ChatMessage) => ChatMessage) =>
    patch(key, (t) => ({ messages: t.messages.map((m) => (m.id === id ? fn(m) : m)) }));

  async function deliver(target: ChatTarget, key: string, messageId: string, text: string, spicy: boolean) {
    const user = useAuth.getState().user;
    if (!user) throw new Error("Sign in again to keep chatting.");
    patch(key, () => ({ typing: true }));
    mapMessage(key, messageId, (m) => ({ ...m, status: "sending" }));
    try {
      const reply =
        target.kind === "s" ? await sendScene(user.uid, target.id, text) : await sendChat(user.uid, target.id, text);
      const now = Date.now() / 1000;
      patch(key, (t) => {
        let messages = t.messages.map((m) => (m.id === messageId ? { ...m, status: undefined } : m));
        if (target.kind === "s" && reply.opening && !messages.some((m) => m.role === "assistant" && m.content === reply.opening)) {
          const at = messages.findIndex((m) => m.id === messageId);
          const opening: ChatMessage = { id: nextMessageId(), role: "assistant", content: reply.opening, timestamp: now - 1 };
          messages = at >= 0 ? [...messages.slice(0, at), opening, ...messages.slice(at)] : [opening, ...messages];
        }
        if (reply.reply || reply.imageUrl || reply.gifUrl) {
          messages = [
            ...messages,
            {
              id: nextMessageId(),
              role: "assistant",
              content: reply.reply,
              timestamp: now,
              imageUrl: reply.imageUrl,
              gifUrl: reply.gifUrl,
            },
          ];
        }
        return { messages, typing: false };
      });
    } catch (error) {
      mapMessage(key, messageId, (m) => ({ ...m, status: "failed" }));
      patch(key, () => ({ typing: false }));
      toast.error(errorMessage(error, "Message not sent. Tap it to try again."));
    }
  }

  function enqueue(key: string, job: () => Promise<void>) {
    const next = (queues.get(key) ?? Promise.resolve()).then(job, job);
    queues.set(key, next);
    next.finally(() => {
      if (queues.get(key) === next) queues.delete(key);
    });
  }

  return {
    threads: {},

    async load(kind, id, force = false) {
      const key = chatKey(kind === "s", id);
      const current = get().threads[key];
      if (!force && current && (current.status === "ready" || current.status === "loading")) {
        if (current.status === "ready") refresh();
        return;
      }
      if (loads.has(key)) return loads.get(key);
      patch(key, (t) => ({ status: t.messages.length ? "ready" : "loading", error: "" }));
      return refresh();

      function refresh() {
        const existing = loads.get(key);
        if (existing) return existing;
        const user = useAuth.getState().user;
        if (!user) return Promise.resolve();
        const job = (async () => {
          try {
            const page = kind === "s"
              ? { messages: await startScene(id), hasMore: false, nextBefore: null, nextBeforeId: null }
              : await getHistory(user.uid, id);
            const live = get().threads[key];
            // Do not replace a thread that is mid-send; the server copy would be one message behind.
            if (live && (live.typing || live.messages.some((m) => m.status))) {
              patch(key, () => ({ status: "ready" }));
              return;
            }
            patch(key, () => ({
              messages: page.messages,
              hasMore: page.hasMore,
              nextBefore: page.nextBefore,
              nextBeforeId: page.nextBeforeId,
              status: "ready",
              error: "",
            }));
          } catch (error) {
            patch(key, (t) => ({
              status: t.messages.length ? "ready" : "error",
              error: errorMessage(error, "Could not load this chat."),
            }));
          } finally {
            loads.delete(key);
          }
        })();
        loads.set(key, job);
        return job;
      }
    },

    async send(target, raw, spicy, prepare) {
      const text = raw.trim();
      if (!text) return { ok: false, reason: "empty" };
      const key = chatKey(target.kind === "s", target.id);

      // The message shows up at once. The allowance checks run behind it, and it is taken back if they fail.
      const message: ChatMessage = {
        id: nextMessageId(),
        role: "user",
        content: text,
        timestamp: Date.now() / 1000,
        status: "sending",
      };
      patch(key, (t) => ({ messages: [...t.messages, message], status: "ready" }));
      const takeBack = () => patch(key, (t) => ({ messages: t.messages.filter((m) => m.id !== message.id) }));

      const paid = activePlanId(usePlan.getState().sub) !== "free";
      if (!paid) {
        const quota = await consumeFreeQuota(spicy);
        if (!quota.allowed) {
          takeBack();
          return { ok: false, reason: "quota", quota };
        }
      } else {
        const spend = await consumePaidMessage(spicy);
        if (!spend.allowed) {
          takeBack();
          return { ok: false, reason: "adult-limit", spend };
        }
      }

      enqueue(key, async () => {
        await prepare?.();
        await deliver(target, key, message.id, text, spicy && paid);
      });
      return { ok: true };
    },

    retry(target, messageId, spicy) {
      const key = chatKey(target.kind === "s", target.id);
      const message = get().threads[key]?.messages.find((m) => m.id === messageId);
      if (!message || message.status !== "failed") return;
      enqueue(key, () => deliver(target, key, messageId, message.content, spicy));
    },

    async loadOlder(kind, id) {
      if (kind === "s") return;
      const key = chatKey(false, id);
      const thread = get().threads[key];
      if (!thread?.hasMore || thread.loadingOlder || thread.nextBefore == null || thread.nextBeforeId == null) return;
      const user = useAuth.getState().user;
      if (!user) return;
      patch(key, () => ({ loadingOlder: true }));
      try {
        const page = await getHistory(user.uid, id, thread.nextBefore ?? undefined, thread.nextBeforeId ?? undefined);
        patch(key, (t) => ({
          messages: [...page.messages, ...t.messages],
          hasMore: page.hasMore,
          nextBefore: page.nextBefore,
          nextBeforeId: page.nextBeforeId,
          loadingOlder: false,
        }));
      } catch {
        patch(key, () => ({ loadingOlder: false }));
      }
    },

    async clear(kind, id) {
      const user = useAuth.getState().user;
      if (!user) return;
      if (kind === "s") await resetScene(id);
      else await resetChat(user.uid, id);
      const key = chatKey(kind === "s", id);
      patch(key, () => ({
        messages: [],
        hasMore: false,
        nextBefore: null,
        nextBeforeId: null,
        status: kind === "s" ? "idle" : "ready",
        typing: false,
      }));
    },
  };
});

export function useThread(kind: ChatKind, id: string): Thread {
  return useThreads((s) => s.threads[chatKey(kind === "s", id)]) ?? EMPTY;
}
