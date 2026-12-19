"use client";

import { Ban, Briefcase, Flag, MapPin, Share2, Trash2, User } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ImageViewer } from "@/components/chat/image-viewer";
import { usePaywall } from "@/components/plans/paywall";
import { CharImage } from "@/components/ui/char-image";
import { fetchCharacterImages } from "@/lib/api";
import type { ChatTarget } from "@/lib/types";
import { cn } from "@/lib/utils";
import { imageUrl } from "@/lib/images";
import { useAuth } from "@/stores/auth";
import { useIsPaid } from "@/stores/plan";
import { useCharacterActions } from "./chat-actions";
import { SpicyButton } from "./spicy-ui";

/** Number of gallery photos free accounts see clear. */
export const FREE_CLEAR_PHOTOS = 2;

export function useGallery(target: ChatTarget | null) {
  const signedIn = Boolean(useAuth((s) => s.user));
  const [state, setState] = useState<{ id: string; images: string[] }>({ id: "", images: [] });
  const id = signedIn && target?.kind === "c" && !target.id.startsWith("UC") ? target.id : "";
  useEffect(() => {
    if (!id) return;
    let live = true;
    fetchCharacterImages(id)
      .then((images) => live && setState({ id, images }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [id]);
  return state.id === id ? state.images : [];
}

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const paid = useIsPaid();
  const paywall = usePaywall();
  const [viewing, setViewing] = useState<string | null>(null);
  if (!images.length) return null;
  return (
    <div>
      <h3 className="mb-2.5 text-[13px] font-bold tracking-wide text-ink-2 uppercase">Photos</h3>
      <div className="grid grid-cols-3 gap-2">
        {images.slice(0, 12).map((src, i) => {
          const locked = !paid && i >= FREE_CLEAR_PHOTOS;
          return (
            <button
              key={src}
              onClick={() => (locked ? paywall.show({ kind: "media" }) : setViewing(imageUrl(src)))}
              className="aspect-square overflow-hidden rounded-xl transition-transform active:scale-95"
              aria-label={locked ? `Unlock photo ${i + 1} of ${name}` : `Open photo ${i + 1} of ${name}`}
            >
              <CharImage src={src} alt={`${name} photo ${i + 1}`} locked={locked} className="size-full" />
            </button>
          );
        })}
      </div>
      <ImageViewer url={viewing} onClose={() => setViewing(null)} />
      {paywall.element}
    </div>
  );
}

function ActionRow({ icon, label, tone, onClick, href }: { icon: ReactNode; label: string; tone?: "danger"; onClick?: () => void; href?: string }) {
  const className = cn(
    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors hover:bg-white/5",
    tone === "danger" ? "text-danger" : "text-ink-2 hover:text-ink",
  );
  return href ? (
    <Link href={href} className={className}>
      {icon}
      {label}
    </Link>
  ) : (
    <button className={className} onClick={onClick}>
      {icon}
      {label}
    </button>
  );
}

/** Profile details shown beside the phone frame (desktop) or in a sheet (tablet). */
export function CharacterInfo({ target, compact }: { target: ChatTarget; compact?: boolean }) {
  const actions = useCharacterActions(target);
  const images = useGallery(target);
  return (
    <div className="space-y-5">
      <div className="relative aspect-[4/4.6] overflow-hidden rounded-3xl border border-line">
        <CharImage src={target.image} alt={target.name} className="absolute inset-0" imgClassName="object-top" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pt-14 pb-4">
          <p className="text-2xl font-bold">
            {target.name}
            {target.age ? <span className="ml-2 text-lg font-medium text-white/75">{target.age}</span> : null}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/75">
            {target.location ? (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" />
                {target.location}
              </span>
            ) : null}
            {target.subtitle && target.subtitle !== target.description ? (
              <span className="flex max-w-full items-center gap-1 truncate">
                <Briefcase className="size-3.5 shrink-0" />
                <span className="truncate">{target.subtitle}</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {target.description ? (
        <div>
          <h3 className="mb-2 text-[13px] font-bold tracking-wide text-ink-2 uppercase">{target.kind === "s" ? "The scene" : "About"}</h3>
          <p className={cn("text-sm leading-relaxed text-ink-2", compact && "line-clamp-6")}>{target.description}</p>
        </div>
      ) : null}

      {target.tags.length ? (
        <div className="flex flex-wrap gap-1.5">
          {target.tags.map((tag) => (
            <span key={tag} className="rounded-full bg-white/7 px-3 py-1.5 text-xs font-semibold text-ink-2">
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      <SpicyButton target={target} inChat />

      <Gallery images={images} name={target.name} />

      <div className="-mx-1 border-t border-line pt-3">
        <ActionRow icon={<User className="size-[18px]" />} label="Full profile" href={`/character/${target.kind}/${encodeURIComponent(target.id)}`} />
        <ActionRow icon={<Share2 className="size-[18px]" />} label="Share" onClick={actions.share} />
        <ActionRow icon={<Trash2 className="size-[18px]" />} label="Delete chat" onClick={actions.askClear} />
        <ActionRow icon={<Flag className="size-[18px]" />} label="Report" onClick={actions.askReport} />
        <ActionRow icon={<Ban className="size-[18px]" />} label="Block" tone="danger" onClick={actions.askBlock} />
      </div>
      {actions.element}
    </div>
  );
}
