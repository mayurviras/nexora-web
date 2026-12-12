"use client";

import { motion, useAnimation } from "framer-motion";
import { MessageCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SearchField } from "@/components/features/search-field";
import { Button, IconButton } from "@/components/ui/button";
import { Avatar } from "@/components/ui/char-image";
import { Badge } from "@/components/ui/chip";
import { EmptyState, Skeleton } from "@/components/ui/empty";
import { ConfirmDialog } from "@/components/ui/sheet";
import { chatHref } from "@/lib/targets";
import type { ChatListItem } from "@/lib/types";
import { cn, errorMessage, timeShort } from "@/lib/utils";
import { deleteConversation } from "@/services/chatlist";
import { useBlocked } from "@/stores/blocked";
import { useChats } from "@/stores/chats";
import { toast } from "@/stores/ui";
import { useRouter } from "next/navigation";

const plain = (text: string) => text.replace(/\*/g, "").replace(/\s+/g, " ").trim();

function Row({
  item,
  active,
  onDelete,
  swipe,
}: {
  item: ChatListItem;
  active: boolean;
  onDelete: (item: ChatListItem) => void;
  swipe: boolean;
}) {
  const controls = useAnimation();
  const body = (
    <Link
      href={chatHref(item.isScene ? "s" : "c", item.characterId)}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center gap-3.5 bg-bg px-4 py-3 transition-colors md:rounded-2xl md:px-3",
        active ? "md:bg-white/[0.07]" : "md:bg-transparent md:hover:bg-white/5",
      )}
    >
      <span className="relative shrink-0">
        <Avatar src={item.image} name={item.name} className="size-[54px]" />
        {item.unread ? <span className="absolute top-0 right-0 size-3.5 rounded-full border-2 border-bg bg-accent" /> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={cn("truncate text-[15px]", item.unread ? "font-bold" : "font-semibold")}>{item.name}</span>
          {item.isScene ? <Badge tone="muted" className="shrink-0 px-2 py-0.5 text-[10px]">Scene</Badge> : null}
          <span className={cn("ml-auto shrink-0 text-xs", item.unread ? "font-semibold text-accent-soft" : "text-ink-3")}>
            {timeShort(item.time)}
          </span>
        </span>
        <span className={cn("mt-0.5 block truncate text-[13px]", item.unread ? "text-ink" : "text-ink-2")}>
          {plain(item.lastMessage) || "Say hello"}
        </span>
      </span>
    </Link>
  );

  if (!swipe) {
    return (
      <div className="group relative">
        {body}
        <IconButton
          label={`Delete chat with ${item.name}`}
          tone="surface"
          className="absolute top-1/2 right-3 hidden size-8 -translate-y-1/2 opacity-0 group-hover:opacity-100 md:flex"
          onClick={() => onDelete(item)}
        >
          <Trash2 className="size-4 text-danger" />
        </IconButton>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden">
      <button
        aria-label={`Delete chat with ${item.name}`}
        onClick={() => {
          controls.start({ x: 0 });
          onDelete(item);
        }}
        className="absolute inset-y-0 right-0 flex w-[88px] items-center justify-center bg-danger text-white"
      >
        <Trash2 className="size-5" />
      </button>
      <motion.div
        animate={controls}
        drag="x"
        dragConstraints={{ left: -88, right: 0 }}
        dragElastic={0.05}
        dragDirectionLock
        onDragEnd={(_, info) => controls.start({ x: info.offset.x < -44 || info.velocity.x < -400 ? -88 : 0 })}
        className="relative touch-pan-y"
      >
        {body}
      </motion.div>
    </div>
  );
}

export function ConversationList({ activeKey, swipe = false, className }: { activeKey?: string; swipe?: boolean; className?: string }) {
  const router = useRouter();
  const items = useChats((s) => s.items);
  const ready = useChats((s) => s.ready);
  const blocked = useBlocked((s) => s.ids);
  const [query, setQuery] = useState("");
  const [removing, setRemoving] = useState<ChatListItem | null>(null);
  const [busy, setBusy] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => !blocked.has(item.characterId) && (!q || item.name.toLowerCase().includes(q) || item.lastMessage.toLowerCase().includes(q)));
  }, [items, blocked, query]);

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      {items.length > 4 || query ? (
        <div className="px-4 pb-3 md:px-3">
          <SearchField value={query} onChange={setQuery} placeholder="Search chats" />
        </div>
      ) : null}

      {!ready ? (
        <div className="space-y-3 px-4 py-2 md:px-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-3.5">
              <Skeleton className="size-[54px] rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3.5 w-4/5" />
              </div>
            </div>
          ))}
        </div>
      ) : !items.length ? (
        <EmptyState
          icon={<MessageCircle className="size-7" />}
          title="No chats yet"
          text="Pick someone on Discover and say hello. Your conversations show up here."
          action={
            <Link href="/discover">
              <Button>Find someone</Button>
            </Link>
          }
        />
      ) : !visible.length ? (
        <EmptyState title="No matches" text="Try a different name." />
      ) : (
        <div className="scroll-area min-h-0 flex-1 md:px-0 md:pb-3">
          <div className="divide-y divide-line md:divide-y-0 md:px-1.5">
            {visible.map((item) => (
              <Row
                key={`${item.isScene ? "s" : "c"}:${item.characterId}`}
                item={item}
                swipe={swipe}
                active={activeKey === `${item.isScene ? "s" : "c"}:${item.characterId}`}
                onDelete={setRemoving}
              />
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        danger
        title="Delete this chat?"
        text={removing ? `Your conversation with ${removing.name} is deleted. This cannot be undone.` : undefined}
        confirmLabel="Delete"
        loading={busy}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          setBusy(true);
          try {
            await deleteConversation(removing.isScene ? "s" : "c", removing.characterId);
            if (activeKey === `${removing.isScene ? "s" : "c"}:${removing.characterId}`) router.replace("/chats");
            toast.success("Chat deleted.");
            setRemoving(null);
          } catch (error) {
            toast.error(errorMessage(error, "Could not delete the chat."));
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
