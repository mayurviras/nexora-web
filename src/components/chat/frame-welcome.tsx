"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Avatar } from "@/components/ui/char-image";
import { Wordmark } from "@/components/ui/logo";
import { useCatalogLoader, useProfiles } from "@/hooks/use-catalog-views";
import { chatHref } from "@/lib/targets";
import { userFirstName, useAuth } from "@/stores/auth";
import { useChats } from "@/stores/chats";

/** What the phone frame shows before a chat is picked. */
export function FrameWelcome() {
  useCatalogLoader();
  useAuth((s) => s.profile.name);
  const chats = useChats((s) => s.items).slice(0, 3);
  const profiles = useProfiles();
  const known = useMemo(() => new Set(chats.map((c) => c.characterId)), [chats]);
  const suggestions = useMemo(() => profiles.filter((p) => !known.has(p.character_id)).slice(0, 5), [profiles, known]);

  return (
    <div className="scroll-area h-full animate-fade-in px-5 py-8">
      <Wordmark size="sm" />
      <h2 className="mt-8 text-2xl leading-tight font-bold">
        Hi {userFirstName()},
        <br />
        who do you want to talk to?
      </h2>

      {chats.length ? (
        <section className="mt-7">
          <h3 className="mb-2 text-[13px] font-bold tracking-wide text-ink-2 uppercase">Pick up where you left off</h3>
          <div className="space-y-1">
            {chats.map((item) => (
              <Link
                key={`${item.isScene}${item.characterId}`}
                href={chatHref(item.isScene ? "s" : "c", item.characterId)}
                className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-white/5"
              >
                <Avatar src={item.image} name={item.name} className="size-12" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{item.name}</span>
                  <span className="block truncate text-[13px] text-ink-2">{item.lastMessage.replace(/\*/g, "")}</span>
                </span>
                <ArrowRight className="size-4 text-ink-3" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {suggestions.length ? (
        <section className="mt-7">
          <h3 className="mb-2 text-[13px] font-bold tracking-wide text-ink-2 uppercase">Meet someone new</h3>
          <div className="space-y-1">
            {suggestions.map((profile) => (
              <Link
                key={profile.character_id}
                href={chatHref("c", profile.character_id)}
                className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-white/5"
              >
                <Avatar src={profile.profile_image} name={profile.name} className="size-12" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">
                    {profile.name}
                    <span className="ml-1.5 font-normal text-ink-3">{profile.age}</span>
                  </span>
                  <span className="block truncate text-[13px] text-ink-2">{profile.tags.slice(0, 3).join(" · ")}</span>
                </span>
                <ArrowRight className="size-4 text-ink-3" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
