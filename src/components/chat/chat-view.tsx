"use client";

import { ArrowDown, Copy, EllipsisVertical, Flag, Flame, Info, Loader2, UserX } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BackButton } from "@/components/layout/page";
import { PlanBadgeLink } from "@/components/plans/plan-badge";
import { usePaywall } from "@/components/plans/paywall";
import { Button, IconButton } from "@/components/ui/button";
import { Avatar, CharImage } from "@/components/ui/char-image";
import { EmptyState, Skeleton } from "@/components/ui/empty";
import { Sheet } from "@/components/ui/sheet";
import { useCatalogLoader, useTarget } from "@/hooks/use-catalog-views";
import { useIsMobile, useVisualViewportFit } from "@/hooks/use-media";
import { useSpicyChat } from "@/hooks/use-spicy";
import { isAdultText } from "@/lib/adult-detector";
import { chatHref } from "@/lib/targets";
import type { ChatKind, ChatMessage, ChatTarget } from "@/lib/types";
import { cn, dayKey, dayLabel } from "@/lib/utils";
import { patchChatEntry } from "@/services/chatlist";
import { peekFreeQuota, type QuotaResult } from "@/services/quota";
import { unblockCharacter } from "@/services/safety";
import { useBlocked } from "@/stores/blocked";
import { useCatalog } from "@/stores/catalog";
import { useChats } from "@/stores/chats";
import { useIsPaid } from "@/stores/plan";
import { useThread, useThreads } from "@/stores/threads";
import { toast } from "@/stores/ui";
import { CharacterMenuSheet, ReportSheet, useCharacterActions } from "./chat-actions";
import { ChatInput, type ChatInputHandle } from "./chat-input";
import { ImageViewer } from "./image-viewer";
import { MessageBubble } from "./message-bubble";
import { SpicyInviteSheet } from "./spicy-ui";
import { TypingIndicator } from "./typing-indicator";

interface Props {
  kind: ChatKind;
  id: string;
  /** True inside the phone frame on tablet and desktop. */
  framed: boolean;
  /** Opens the info panel beside the frame. Without it the header links to the profile page. */
  onInfo?: () => void;
  /** The profile is already on screen beside the frame. */
  hideInfo?: boolean;
}

function aiWantsSpicy(text: string): boolean {
  const value = text.toLowerCase();
  return (
    value.includes("spicy chat") ||
    value.includes("spicychat") ||
    value.includes("turn on spicy") ||
    value.includes("spicy chat on") ||
    value.includes("spicy on karo")
  );
}

function starters(target: ChatTarget, hinglish: boolean): string[] {
  if (target.kind === "s") {
    return ["*smiles and steps closer*", "Tell me what you are thinking", "*looks into your eyes* So, what now?"];
  }
  return hinglish
    ? ["Hey, kaisi ho?", "Kya kar rahi ho abhi?", "Apne baare me batao", "Tumhe miss kiya 😉"]
    : ["Hey, how are you?", "Tell me about yourself", "What are you up to right now?", "I was thinking about you 😉"];
}

export function ChatView({ kind, id, framed, onInfo, hideInfo }: Props) {
  useCatalogLoader();
  const { target, loading } = useTarget(kind, id);
  const thread = useThread(kind, id);
  const load = useThreads((s) => s.load);
  const loadOlder = useThreads((s) => s.loadOlder);
  const send = useThreads((s) => s.send);
  const retry = useThreads((s) => s.retry);
  const paid = useIsPaid();
  const language = useCatalog((s) => s.language);
  const blocked = useBlocked((s) => s.ids.has(id));
  const chatItem = useChats((s) => s.items.find((c) => c.characterId === id && c.isScene === (kind === "s")));
  const isMobile = useIsMobile();
  const frame = useRef<HTMLDivElement>(null);
  useVisualViewportFit(frame, !framed && isMobile);

  const paywall = usePaywall();
  const showPaywall = paywall.show;
  const actions = useCharacterActions(target);
  const spicy = useSpicyChat(target, showPaywall);

  const [invite, setInvite] = useState<null | { fromHer: boolean }>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<ChatMessage | null>(null);
  const [reporting, setReporting] = useState<string | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [quota, setQuota] = useState<QuotaResult | null>(null);
  const [showJump, setShowJump] = useState(false);

  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const input = useRef<ChatInputHandle>(null);

  useEffect(() => {
    load(kind, id);
  }, [kind, id, load]);

  // Opening a chat clears its unread dot.
  const unread = chatItem?.unread;
  useEffect(() => {
    if (!unread || !target) return;
    patchChatEntry(kind, id, { unread: false }, { name: target.name, image: target.image, description: target.description }).catch(() => {});
  }, [unread, kind, id, target]);

  const messageCount = thread.messages.length;
  const spicyOn = spicy.on;
  useEffect(() => {
    if (paid) return;
    peekFreeQuota(spicyOn).then(setQuota).catch(() => {});
  }, [paid, messageCount, spicyOn]);

  // Spicy Chat invites, same triggers as the app: she asks for it, or you keep sending adult messages.
  const spicyOnRef = useRef(spicyOn);
  spicyOnRef.current = spicyOn;
  const enteredAt = useRef(Date.now() / 1000);
  const seenReplies = useRef(new Set<string>());
  const inviteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    enteredAt.current = Date.now() / 1000;
    seenReplies.current = new Set();
    setInvite(null);
    return () => {
      if (inviteTimer.current) clearTimeout(inviteTimer.current);
    };
  }, [kind, id]);

  useEffect(() => {
    if (thread.status !== "ready") return;
    for (const message of thread.messages) {
      if (message.role !== "assistant" || seenReplies.current.has(message.content)) continue;
      seenReplies.current.add(message.content);
      // Messages that were already there when the chat opened do not count.
      if (message.timestamp < enteredAt.current - 1) continue;
      if (!aiWantsSpicy(message.content)) continue;
      if (inviteTimer.current) clearTimeout(inviteTimer.current);
      inviteTimer.current = setTimeout(() => {
        if (!spicyOnRef.current) setInvite({ fromHer: true });
      }, 3000);
      break;
    }
  }, [thread.messages, thread.status]);

  const noteAdultMessage = useCallback(
    (text: string) => {
      if (spicyOnRef.current || !isAdultText(text)) return;
      const key = `nexora.spicy.count.${kind}.${id}`;
      let count = 0;
      try {
        count = Number(localStorage.getItem(key) || 0) + 1;
        localStorage.setItem(key, String(count));
      } catch {
        count = 1;
      }
      if (count % 2 === 0) setInvite({ fromHer: false });
    },
    [kind, id],
  );

  const scrollToBottom = useCallback((smooth: boolean) => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const initial = useRef(true);
  useLayoutEffect(() => {
    if (!stick.current) return;
    scrollToBottom(!initial.current);
    if (messageCount) initial.current = false;
  }, [messageCount, thread.typing, thread.status, scrollToBottom]);

  // Keep the latest message in view when the box resizes (keyboard, frame resize).
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (stick.current) scrollToBottom(false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [scrollToBottom, target?.id]);

  const rows = useMemo(() => {
    const list = thread.messages;
    return list.map((message, i) => {
      const prev = list[i - 1];
      const next = list[i + 1];
      const first = !prev || prev.role !== message.role || message.timestamp - prev.timestamp > 180;
      const last = !next || next.role !== message.role || next.timestamp - message.timestamp > 180;
      const newDay = !prev || dayKey(new Date(prev.timestamp * 1000)) !== dayKey(new Date(message.timestamp * 1000));
      return { message, first, last, newDay };
    });
  }, [thread.messages]);

  const syncSpicyFlag = spicy.syncFlag;
  const handleSend = useCallback(
    async (text: string) => {
      if (!target) return false;
      stick.current = true;
      // While Spicy Chat is on, every user message counts as spicy.
      const spicyMode = spicyOn;
      const result = await send(target, text, spicyMode, syncSpicyFlag);
      if (result.ok) {
        noteAdultMessage(text);
        if (result.spicyExhausted && spicyOn) {
          await spicy.disable({ silent: true });
          showPaywall({ kind: "on-demand", spicy: true });
        } else if (result.totalExhausted) {
          showPaywall(paid ? { kind: "on-demand", spicy: spicyOn } : { kind: "generic" });
        }
        return true;
      }
      if (result.reason === "quota") {
        if (result.quota.block === "spicy" && spicyOn) {
          await spicy.disable({ silent: true });
        }
        showPaywall({ kind: "quota", quota: result.quota });
      } else if (result.reason === "adult-limit") {
        if ((result.spend?.block === "daily-spicy" || result.spend?.spicy) && spicyOn) {
          await spicy.disable({ silent: true });
        }
        showPaywall({ kind: "on-demand", spicy: Boolean(result.spend?.spicy || spicyOn) });
      }
      return false;
    },
    [target, send, showPaywall, spicyOn, syncSpicyFlag, noteAdultMessage, spicy, paid],
  );

  const turnOnFromInvite = useCallback(async () => {
    setInvite(null);
    await spicy.enable("chat");
  }, [spicy]);

  const hinglish = ["hi", "hinglish"].includes(language.toLowerCase());
  const showStarters = target && thread.status === "ready" && !thread.typing && thread.messages.filter((m) => m.role === "user").length === 0;

  const profileHref = `/character/${kind}/${encodeURIComponent(id)}`;

  if (!target && !loading) {
    return (
      <div className="flex h-full flex-col bg-bg">
        <div className="flex items-center px-2 pt-safe pb-2">{!framed ? <BackButton fallback="/chats" /> : null}</div>
        <EmptyState
          className="flex-1"
          title="Character not found"
          text="This character may have been removed."
          action={
            <Link href="/discover">
              <Button>Browse characters</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div ref={frame} className="relative flex h-full min-h-0 flex-col bg-bg">
      <header className={cn("flex shrink-0 items-center gap-1 border-b border-line bg-bg/92 px-2 py-2 backdrop-blur-xl", !framed && "pt-[calc(var(--safe-top)+8px)]")}>
        {!framed ? <BackButton fallback="/chats" className="ml-0" /> : null}
        {target ? (
          hideInfo ? (
            <div className="flex min-w-0 flex-1 items-center gap-3 p-1 pr-2">
              <HeaderIdentity target={target} />
            </div>
          ) : onInfo ? (
            <button onClick={onInfo} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-1 pr-2 text-left transition-colors hover:bg-white/5">
              <HeaderIdentity target={target} />
            </button>
          ) : (
            <Link href={profileHref} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-1 pr-2 transition-colors hover:bg-white/5">
              <HeaderIdentity target={target} />
            </Link>
          )
        ) : (
          <div className="flex flex-1 items-center gap-3 p-1">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="h-4 w-28" />
          </div>
        )}
        {!paid && !framed ? <PlanBadgeLink /> : null}
        {target ? (
          <IconButton
            label={spicy.busy ? "Updating Spicy Chat" : spicyOn ? "Turn off Spicy Chat" : "Turn on Spicy Chat"}
            onClick={() => spicy.toggle()}
            disabled={spicy.busy}
            className={spicyOn ? "text-accent" : undefined}
          >
            {spicy.busy ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <Flame className={cn("size-5", spicyOn && "fill-accent/30")} />
            )}
          </IconButton>
        ) : null}
        {onInfo ? (
          <IconButton label="Profile" onClick={onInfo}>
            <Info className="size-5" />
          </IconButton>
        ) : null}
        <IconButton label="More" onClick={() => setMenuOpen(true)} disabled={!target}>
          <EllipsisVertical className="size-5" />
        </IconButton>
      </header>

      <div className="relative min-h-0 flex-1">
        <div
          ref={scroller}
          onScroll={(event) => {
            const el = event.currentTarget;
            const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
            stick.current = gap < 140;
            setShowJump(gap > 420);
            if (!initial.current && el.scrollTop < 80 && thread.hasMore && !thread.loadingOlder && kind !== "s") {
              const prevHeight = el.scrollHeight;
              const prevTop = el.scrollTop;
              void loadOlder(kind, id).then(() => {
                requestAnimationFrame(() => {
                  el.scrollTop = prevTop + (el.scrollHeight - prevHeight);
                });
              });
            }
          }}
          className="scroll-area h-full px-3.5 pt-4 pb-3"
          aria-live="polite"
        >
          {target ? <IntroCard target={target} profileHref={profileHref} /> : null}

          {thread.status === "loading" && !thread.messages.length ? (
            <div className="mt-6 space-y-3">
              <Skeleton className="h-12 w-[62%] rounded-[20px]" />
              <Skeleton className="ml-auto h-10 w-[40%] rounded-[20px]" />
              <Skeleton className="h-16 w-[70%] rounded-[20px]" />
            </div>
          ) : null}

          {thread.status === "error" && !thread.messages.length ? (
            <EmptyState
              title="Could not load this chat"
              text={thread.error}
              action={<Button onClick={() => load(kind, id, true)}>Try again</Button>}
            />
          ) : null}

          {rows.map(({ message, first, last, newDay }) => (
            <div key={message.id}>
              {newDay ? (
                <div className="my-4 flex justify-center">
                  <span className="rounded-full bg-white/6 px-3 py-1 text-[11px] font-semibold text-ink-3">{dayLabel(message.timestamp)}</span>
                </div>
              ) : null}
              <MessageBubble
                message={message}
                first={first}
                last={last}
                mediaLocked={!paid && message.role === "assistant"}
                onMenu={setSelected}
                onRetry={(messageId) => target && retry(target, messageId, spicyOn)}
                onOpenImage={setViewing}
                onUnlock={() => showPaywall({ kind: "media" })}
              />
            </div>
          ))}

          {thread.typing ? <TypingIndicator /> : null}
        </div>

        {showJump ? (
          <button
            aria-label="Jump to latest"
            onClick={() => {
              stick.current = true;
              scrollToBottom(true);
            }}
            className="absolute right-4 bottom-3 flex size-10 animate-pop items-center justify-center rounded-full border border-line-strong bg-surface-3 shadow-xl"
          >
            <ArrowDown className="size-5" />
          </button>
        ) : null}
      </div>

      <footer className="shrink-0 border-t border-line bg-bg px-3 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))]">
        {blocked ? (
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
            <UserX className="size-5 shrink-0 text-ink-2" />
            <p className="flex-1 text-sm text-ink-2">You blocked this character.</p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => unblockCharacter(id).then(() => toast.success("Unblocked.")).catch(() => toast.error("Could not unblock."))}
            >
              Unblock
            </Button>
          </div>
        ) : (
          <>
            {showStarters && target ? (
              <div className="no-scrollbar -mx-3 mb-2.5 flex gap-2 overflow-x-auto px-3">
                {starters(target, hinglish).map((text) => (
                  <button
                    key={text}
                    onClick={() => handleSend(text)}
                    className="shrink-0 rounded-full border border-line bg-surface px-3.5 py-2 text-[13px] font-medium text-ink-2 transition-[background,transform] hover:bg-surface-2 hover:text-ink active:scale-95"
                  >
                    {text}
                  </button>
                ))}
              </div>
            ) : null}
            {!paid && quota?.allowed && quota.remaining !== null && quota.remaining <= 10 ? (
              <button
                onClick={() => showPaywall({ kind: "generic" })}
                className="mb-2.5 flex w-full items-center justify-between rounded-xl bg-accent/10 px-3.5 py-2 text-xs font-semibold text-accent-soft"
              >
                <span>{quota.remaining} free messages left today</span>
                <span className="underline underline-offset-2">Go unlimited</span>
              </button>
            ) : null}
            <ChatInput
              ref={input}
              disabled={!target || thread.status === "loading"}
              placeholder={target ? `Message ${target.name}` : "Type a message"}
              onSend={handleSend}
            />
          </>
        )}
      </footer>

      {target ? (
        <CharacterMenuSheet
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          target={target}
          actions={actions}
          spicy={{ on: spicyOn, busy: spicy.busy, onToggle: () => spicy.toggle() }}
        />
      ) : null}
      {target ? (
        <SpicyInviteSheet
          open={invite !== null}
          name={target.name}
          fromHer={invite?.fromHer ?? false}
          hindi={language.toLowerCase() === "hi"}
          busy={spicy.busy}
          onEnable={turnOnFromInvite}
          onClose={() => setInvite(null)}
        />
      ) : null}

      <Sheet open={Boolean(selected)} onClose={() => setSelected(null)} size="sm" title="Message">
        {selected ? (
          <div className="-mx-2 pb-1">
            <p className="mx-2 mb-3 line-clamp-4 rounded-2xl border border-line bg-surface-2 p-3 text-[13px] leading-relaxed text-ink-2">{selected.content}</p>
            <MessageAction
              icon={<Copy className="size-[18px]" />}
              label="Copy text"
              onClick={() => {
                navigator.clipboard.writeText(selected.content).then(() => toast.success("Copied."));
                setSelected(null);
              }}
            />
            <MessageAction
              icon={<Flag className="size-[18px]" />}
              label="Report this message"
              onClick={() => {
                setReporting(selected.content);
                setSelected(null);
              }}
            />
          </div>
        ) : null}
      </Sheet>
      {target ? <ReportSheet open={reporting !== null} onClose={() => setReporting(null)} target={target} message={reporting ?? ""} /> : null}
      <ImageViewer url={viewing} onClose={() => setViewing(null)} />
      {actions.element}
      {paywall.element}
    </div>
  );
}

function MessageAction({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3.5 rounded-2xl px-3 py-3.5 text-left text-[15px] font-semibold transition-colors hover:bg-white/5 active:bg-white/8"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-white/6">{icon}</span>
      {label}
    </button>
  );
}

function headerSubtitle(target: ChatTarget): string {
  if (target.kind === "s") return target.subtitle ? `Scene · ${target.subtitle}` : "Scene";
  if (target.subtitle && target.subtitle.length <= 32 && target.subtitle !== target.description) return target.subtitle;
  return target.location || target.category || "Character";
}

function HeaderIdentity({ target }: { target: ChatTarget }) {
  return (
    <>
      <Avatar src={target.image} name={target.name} className="size-10" />
      <span className="min-w-0">
        <span className="block truncate text-[15px] leading-tight font-bold">{target.name}</span>
        <span className="mt-0.5 block truncate text-xs text-ink-3">{headerSubtitle(target)}</span>
      </span>
    </>
  );
}

function IntroCard({ target, profileHref }: { target: ChatTarget; profileHref: string }) {
  return (
    <div className="mx-auto flex max-w-[320px] flex-col items-center rounded-3xl border border-line bg-surface px-5 py-5 text-center">
      <Link href={profileHref} aria-label={`${target.name} profile`}>
        <CharImage src={target.image} alt={target.name} className="size-20 rounded-full" imgClassName="object-top" />
      </Link>
      <p className="mt-3 text-lg font-bold">
        {target.name}
        {target.age ? <span className="ml-1.5 font-medium text-ink-2">{target.age}</span> : null}
      </p>
      {target.location ? <p className="text-xs text-ink-3">{target.location}</p> : null}
      {target.description ? <p className="mt-2.5 line-clamp-4 text-[13px] leading-relaxed text-ink-2">{target.description}</p> : null}
      {target.tags.length ? (
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {target.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="rounded-full bg-white/7 px-2.5 py-1 text-[11px] font-semibold text-ink-2">
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export { chatHref };
