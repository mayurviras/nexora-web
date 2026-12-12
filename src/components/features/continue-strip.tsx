"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/char-image";
import { chatHref } from "@/lib/targets";
import { useChats } from "@/stores/chats";

/** Quick way back into recent chats from the home screen. */
export function ContinueStrip({ compact }: { compact?: boolean }) {
  const items = useChats((s) => s.items).slice(0, 12);
  if (!items.length) return null;
  return (
    <section aria-label="Continue chatting" className={compact ? "" : "mb-5"}>
      {compact ? null : <h2 className="mb-3 text-[13px] font-bold tracking-wide text-ink-2 uppercase">Continue</h2>}
      <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        {items.map((item) => (
          <Link
            key={`${item.isScene ? "s" : "c"}${item.characterId}`}
            href={chatHref(item.isScene ? "s" : "c", item.characterId)}
            className="group flex w-[68px] shrink-0 flex-col items-center gap-1.5"
          >
            <span className="relative">
              <Avatar
                src={item.image}
                name={item.name}
                className="size-16 ring-2 ring-line transition-[box-shadow,transform] group-active:scale-95 group-hover:ring-accent/60"
              />
              {item.unread ? <span className="absolute top-0 right-0 size-3.5 rounded-full border-2 border-bg bg-accent" /> : null}
            </span>
            <span className="w-full truncate text-center text-xs font-medium text-ink-2">{item.name}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
