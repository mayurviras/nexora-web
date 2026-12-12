"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import { CharacterInfo } from "@/components/chat/character-info";
import { ConversationList } from "@/components/chat/conversation-list";
import { CharacterCard } from "@/components/features/cards";
import { ContinueStrip } from "@/components/features/continue-strip";
import { useCatalogLoader, useProfiles, useTarget } from "@/hooks/use-catalog-views";
import { useElementSize } from "@/hooks/use-media";
import type { ChatKind } from "@/lib/types";
import { PhoneFrame } from "./phone-frame";
import { WorkspaceContext, type WorkspaceMode } from "./workspace-context";

const PAD = 20;
const GAP = 20;
const LIST_W = 300;
const PANEL_W = 320;
const FRAME_OUTER_W = 408;
const STRIP_H = 104;

export function parseChatPath(pathname: string): { kind: ChatKind; id: string } | null {
  const match = pathname.match(/^\/chats\/([cs])\/([^/]+)/);
  if (!match) return null;
  let id = match[2];
  try {
    id = decodeURIComponent(id);
  } catch {}
  return { kind: match[1] as ChatKind, id };
}

/**
 * Tablet and desktop chat: the conversation lives in a phone frame and the
 * rest of the screen holds the chat list on the left and the profile on the
 * right, as far as the width allows.
 */
export function ChatWorkspace({ children }: { children: ReactNode }) {
  const [setNode, size] = useElementSize<HTMLDivElement>();
  const pathname = usePathname();
  const open = parseChatPath(pathname);

  const mode: WorkspaceMode =
    size.width >= LIST_W + FRAME_OUTER_W + PANEL_W + GAP * 2 + PAD * 2
      ? "three"
      : size.width >= LIST_W + FRAME_OUTER_W + GAP + PAD * 2
        ? "two"
        : "one";

  const available = size.height - PAD * 2 - (mode === "one" ? STRIP_H + GAP : 0);
  const frameHeight = Math.max(520, Math.min(available, 880));

  return (
    <WorkspaceContext.Provider value={mode}>
      <div ref={setNode} className="scroll-area h-full w-full">
        <div
          className="mx-auto flex min-h-full w-fit max-w-full items-center justify-center"
          style={{ padding: PAD, gap: GAP, flexDirection: mode === "one" ? "column" : "row" }}
        >
          {mode === "one" ? (
            <div className="w-full" style={{ maxWidth: FRAME_OUTER_W, height: STRIP_H }}>
              <ContinueStrip compact />
            </div>
          ) : (
            <aside
              className="flex shrink-0 flex-col overflow-hidden rounded-[28px] border border-line bg-surface/70"
              style={{ width: LIST_W, height: frameHeight }}
            >
              <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <h2 className="text-xl font-bold">Chats</h2>
                <Link href="/discover" className="text-[13px] font-semibold text-accent-soft hover:underline">
                  Find new
                </Link>
              </div>
              <ConversationList className="flex-1" activeKey={open ? `${open.kind}:${open.id}` : undefined} />
            </aside>
          )}

          <PhoneFrame height={frameHeight}>{children}</PhoneFrame>

          {mode === "three" ? (
            <aside
              className="scroll-area shrink-0 rounded-[28px] border border-line bg-surface/70 p-4"
              style={{ width: PANEL_W, height: frameHeight }}
            >
              {open ? <InfoColumn kind={open.kind} id={open.id} /> : <SuggestionColumn />}
            </aside>
          ) : null}
        </div>
      </div>
    </WorkspaceContext.Provider>
  );
}

function InfoColumn({ kind, id }: { kind: ChatKind; id: string }) {
  const { target } = useTarget(kind, id);
  if (!target) return <SuggestionColumn />;
  return <CharacterInfo key={`${kind}:${id}`} target={target} />;
}

function SuggestionColumn() {
  useCatalogLoader();
  const profiles = useProfiles();
  const picks = useMemo(() => profiles.slice(0, 6), [profiles]);
  return (
    <div>
      <h2 className="text-lg font-bold">Discover</h2>
      <p className="mt-1 mb-4 text-sm text-ink-2">Start a chat with someone new.</p>
      <div className="grid grid-cols-2 gap-2.5">
        {picks.map((profile) => (
          <CharacterCard key={profile.character_id} profile={profile} className="rounded-2xl" />
        ))}
      </div>
      <Link href="/discover" className="mt-4 block text-center text-sm font-semibold text-accent-soft hover:underline">
        See everyone
      </Link>
    </div>
  );
}
