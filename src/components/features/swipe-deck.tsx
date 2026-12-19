"use client";

import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import { Info, MapPin, MessageCircle, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CharImage } from "@/components/ui/char-image";
import { gatedHref } from "@/lib/nav";
import { chatHref } from "@/lib/targets";
import type { Profile } from "@/lib/types";
import { useAuth } from "@/stores/auth";

type Dir = 1 | -1;

function DeckCard({ profile, depth }: { profile: Profile; depth: number }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-[28px] border border-line bg-surface shadow-xl"
      style={{ transform: `translateY(${depth * 12}px) scale(${1 - depth * 0.05})`, opacity: 1 - depth * 0.25, zIndex: 10 - depth }}
    >
      <CharImage src={profile.profile_image} alt={profile.name} className="size-full" imgClassName="object-top" />
    </div>
  );
}

const exitVariants = {
  exit: (direction: Dir) => ({
    x: direction * 520,
    rotate: direction * 16,
    opacity: 0,
    transition: { duration: 0.28, ease: "easeIn" as const },
  }),
};

function TopCard({ profile, onSwipe }: { profile: Profile; onSwipe: (dir: Dir) => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-12, 0, 12]);
  const chatOpacity = useTransform(x, [30, 140], [0, 1]);
  const skipOpacity = useTransform(x, [-140, -30], [1, 0]);

  return (
    <motion.div
      className="absolute inset-0 z-20 cursor-grab touch-pan-y overflow-hidden rounded-[28px] border border-line bg-surface shadow-2xl active:cursor-grabbing"
      style={{ x, rotate }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={(_, info) => {
        if (info.offset.x > 110 || info.velocity.x > 600) onSwipe(1);
        else if (info.offset.x < -110 || info.velocity.x < -600) onSwipe(-1);
      }}
      initial={{ scale: 0.95, y: 12 }}
      animate={{ scale: 1, y: 0 }}
      variants={exitVariants}
      exit="exit"
      transition={{ type: "spring", stiffness: 420, damping: 34 }}
    >
      <CharImage src={profile.profile_image} alt={profile.name} className="size-full" imgClassName="object-top" priority />

      <motion.span
        style={{ opacity: chatOpacity }}
        className="absolute top-6 left-6 -rotate-12 rounded-xl border-2 border-ok px-3 py-1 text-lg font-extrabold tracking-wider text-ok"
      >
        CHAT
      </motion.span>
      <motion.span
        style={{ opacity: skipOpacity }}
        className="absolute top-6 right-6 rotate-12 rounded-xl border-2 border-ink-2 px-3 py-1 text-lg font-extrabold tracking-wider text-ink-2"
      >
        SKIP
      </motion.span>

      <Link
        href={`/character/c/${encodeURIComponent(profile.character_id)}`}
        draggable={false}
        className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-black/90 via-black/55 to-transparent px-5 pt-24 pb-5"
      >
        <p className="text-[26px] leading-tight font-bold">
          {profile.name}
          <span className="ml-2 text-xl font-medium text-white/75">{profile.age}</span>
        </p>
        {profile.location ? (
          <p className="mt-1 flex items-center gap-1 text-sm text-white/75">
            <MapPin className="size-3.5" />
            {profile.location}
          </p>
        ) : null}
        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-white/80">{profile.description}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {profile.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="rounded-full bg-white/14 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
              {tag}
            </span>
          ))}
        </div>
      </Link>
    </motion.div>
  );
}

export function SwipeDeck({ profiles }: { profiles: Profile[] }) {
  const router = useRouter();
  const signedOut = useAuth((s) => s.status === "signed-out");
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<Dir>(1);

  // A new filter or search starts the deck over.
  const signature = profiles.length ? `${profiles.length}:${profiles[0].character_id}` : "empty";
  const [seen, setSeen] = useState(signature);
  if (seen !== signature) {
    setSeen(signature);
    setIndex(0);
  }

  const current = profiles[index];

  const swipe = (direction: Dir) => {
    if (!current) return;
    setDir(direction);
    setIndex((i) => i + 1);
    if (direction === 1) router.push(gatedHref(chatHref("c", current.character_id), signedOut));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.closest("input, textarea")) return;
      if (event.key === "ArrowRight") swipe(1);
      if (event.key === "ArrowLeft") swipe(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!profiles.length) return null;

  if (!current) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center py-16 text-center">
        <div className="mb-4 flex size-16 items-center justify-center rounded-3xl border border-line bg-surface text-accent-soft">
          <RotateCcw className="size-7" />
        </div>
        <h3 className="text-lg font-bold">You have seen everyone</h3>
        <p className="mt-1.5 text-sm text-ink-2">New characters land often. Go through the stack again or browse the grid.</p>
        <Button className="mt-5" onClick={() => setIndex(0)}>
          Start over
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div className="relative aspect-[3/4.1] max-h-[max(380px,calc(100dvh-390px))] w-full">
        {profiles[index + 2] ? <DeckCard profile={profiles[index + 2]} depth={2} /> : null}
        {profiles[index + 1] ? <DeckCard profile={profiles[index + 1]} depth={1} /> : null}
        <AnimatePresence custom={dir} initial={false}>
          <TopCard key={current.character_id} profile={current} onSwipe={swipe} />
        </AnimatePresence>
      </div>

      <div className="mt-7 flex items-center justify-center gap-5">
        <button
          aria-label="Skip"
          onClick={() => swipe(-1)}
          className="flex size-14 items-center justify-center rounded-full border border-line-strong bg-surface text-ink-2 transition-transform active:scale-90 hover:text-ink"
        >
          <X className="size-6" />
        </button>
        <button
          aria-label={`Chat with ${current.name}`}
          onClick={() => swipe(1)}
          className="flex size-[68px] items-center justify-center rounded-full bg-accent text-white shadow-[0_10px_28px_-8px_rgb(255_61_127/0.8)] transition-transform active:scale-90"
        >
          <MessageCircle className="size-7" />
        </button>
        <Link
          aria-label={`About ${current.name}`}
          href={`/character/c/${encodeURIComponent(current.character_id)}`}
          className="flex size-14 items-center justify-center rounded-full border border-line-strong bg-surface text-ink-2 transition-transform active:scale-90 hover:text-ink"
        >
          <Info className="size-6" />
        </Link>
      </div>
      <p className="mt-4 text-center text-xs text-ink-3">
        Swipe right to chat
      </p>
    </div>
  );
}
