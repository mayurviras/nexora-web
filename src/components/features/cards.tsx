"use client";

import { Flame, MapPin } from "lucide-react";
import Link from "next/link";
import { CharImage } from "@/components/ui/char-image";
import { Skeleton } from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import type { Profile, Scene } from "@/lib/types";

export function CharacterCard({ profile, priority, className }: { profile: Profile; priority?: boolean; className?: string }) {
  return (
    <Link
      href={`/character/c/${encodeURIComponent(profile.character_id)}`}
      className={cn(
        "group relative block aspect-[3/4] overflow-hidden rounded-[20px] border border-line bg-surface transition-transform duration-200 active:scale-[0.975] md:hover:-translate-y-0.5 md:hover:border-line-strong",
        className,
      )}
    >
      <CharImage
        src={profile.profile_image}
        alt={profile.name}
        priority={priority}
        className="absolute inset-0"
        imgClassName="object-top transition-transform duration-500 md:group-hover:scale-[1.04]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3.5 pt-14 pb-3.5">
        <p className="truncate text-[17px] leading-tight font-bold">
          {profile.name}
          <span className="ml-1.5 font-medium text-white/75">{profile.age}</span>
        </p>
        {profile.location ? (
          <p className="mt-1 flex items-center gap-1 truncate text-xs text-white/70">
            <MapPin className="size-3 shrink-0" />
            {profile.location}
          </p>
        ) : null}
        {profile.tags.length ? (
          <p className="mt-2 truncate text-[11px] font-semibold text-accent-soft">{profile.tags.slice(0, 3).join("  ·  ")}</p>
        ) : null}
      </div>
    </Link>
  );
}

const HEAT_STYLE: Record<string, string> = {
  Normal: "bg-white/10 text-ink",
  Bold: "bg-warn/20 text-warn",
  Dirty: "bg-accent/20 text-accent-soft",
};

export function SceneCard({ scene, priority }: { scene: Scene; priority?: boolean }) {
  return (
    <Link
      href={`/character/s/${encodeURIComponent(scene.character_id)}`}
      className="group flex gap-3.5 rounded-[20px] border border-line bg-surface p-3 transition-[transform,border-color] duration-200 active:scale-[0.985] md:hover:border-line-strong"
    >
      <CharImage
        src={scene.profile_image}
        alt={scene.name}
        priority={priority}
        className="aspect-[3/4] w-[104px] shrink-0 rounded-2xl sm:w-[120px]"
        imgClassName="object-top"
      />
      <div className="flex min-w-0 flex-1 flex-col py-0.5">
        <div className="flex items-center gap-2">
          <p className="truncate text-base font-bold">
            {scene.name}
            <span className="ml-1.5 text-sm font-medium text-ink-2">{scene.age}</span>
          </p>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">{scene.relationship}</span>
          <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold", HEAT_STYLE[scene.heat] ?? HEAT_STYLE.Normal)}>
            {scene.heat === "Dirty" || scene.heat === "Bold" ? <Flame className="size-3" /> : null}
            {scene.heat}
          </span>
        </div>
        <p className="mt-2.5 line-clamp-4 text-[13px] leading-relaxed text-ink-2">{scene.scenario}</p>
        <p className="mt-auto pt-2 text-xs font-semibold text-accent-soft">Start this scene →</p>
      </div>
    </Link>
  );
}

export function CardGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="aspect-[3/4] rounded-[20px]" />
      ))}
    </>
  );
}

export function SceneListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-[164px] rounded-[20px]" />
      ))}
    </>
  );
}
