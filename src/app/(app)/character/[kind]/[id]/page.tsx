"use client";

import { Briefcase, EllipsisVertical, MapPin, MessageCircle, Quote } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CharacterCard } from "@/components/features/cards";
import { CharacterMenuSheet, useCharacterActions } from "@/components/chat/chat-actions";
import { Gallery, useGallery } from "@/components/chat/character-info";
import { ImageViewer } from "@/components/chat/image-viewer";
import { SpicyButton } from "@/components/chat/spicy-ui";
import { BackButton } from "@/components/layout/page";
import { Button, IconButton } from "@/components/ui/button";
import { CharImage } from "@/components/ui/char-image";
import { EmptyState, Skeleton } from "@/components/ui/empty";
import { useCatalogLoader, useProfiles, useTarget } from "@/hooks/use-catalog-views";
import { imageUrl } from "@/lib/images";
import { gatedHref } from "@/lib/nav";
import { chatHref } from "@/lib/targets";
import type { ChatKind } from "@/lib/types";
import { useAuth } from "@/stores/auth";
import { useChats } from "@/stores/chats";

export default function CharacterPage() {
  const params = useParams<{ kind: string; id: string }>();
  const kind: ChatKind = params.kind === "s" ? "s" : "c";
  let id = params.id;
  try {
    id = decodeURIComponent(id);
  } catch {}

  useCatalogLoader();
  const { target, loading } = useTarget(kind, id);
  const images = useGallery(target);
  const profiles = useProfiles();
  const hasChat = useChats((s) => s.items.some((c) => c.characterId === id && c.isScene === (kind === "s")));
  const signedOut = useAuth((s) => s.status === "signed-out");
  const actions = useCharacterActions(target);
  const [menu, setMenu] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);

  const related = useMemo(() => {
    if (!target || kind !== "c") return [];
    return profiles.filter((p) => p.character_id !== id && (!target.category || p.category === target.category)).slice(0, 8);
  }, [profiles, target, kind, id]);

  if (!target) {
    return (
      <div className="h-full animate-push-in">
        <div className="px-2 pt-safe pt-3">
          <BackButton fallback="/discover" />
        </div>
        {loading ? (
          <div className="mx-auto max-w-4xl space-y-4 p-4">
            <Skeleton className="aspect-[3/4] max-h-[60dvh] w-full rounded-3xl" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <EmptyState title="Character not found" text="This character may have been removed." action={<Link href="/discover"><Button>Browse characters</Button></Link>} />
        )}
      </div>
    );
  }

  const cta = (
    <Link href={gatedHref(chatHref(kind, id), signedOut)} className="block">
      <Button size="lg" block icon={<MessageCircle className="size-5" />}>
        {hasChat ? `Continue with ${target.name}` : kind === "s" ? "Start this scene" : `Chat with ${target.name}`}
      </Button>
    </Link>
  );

  return (
    <div className="relative h-full animate-push-in">
      <div className="scroll-area h-full pb-28 md:pb-10">
        <div className="mx-auto w-full max-w-5xl md:px-8 md:pt-6">
          <div className="hidden md:block">
            <BackButton fallback="/discover" className="mb-2" />
          </div>
          <div className="md:grid md:grid-cols-[minmax(0,420px)_minmax(0,1fr)] md:gap-10">
            <div className="relative">
              <button
                onClick={() => setViewing(imageUrl(target.image))}
                className="relative block aspect-[3/4] w-full overflow-hidden bg-surface md:rounded-[28px] md:border md:border-line"
                aria-label="View photo"
              >
                <CharImage src={target.image} alt={target.name} priority className="absolute inset-0" imgClassName="object-top" />
                <span className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-bg to-transparent md:hidden" />
              </button>
              <div className="absolute top-[calc(var(--safe-top)+12px)] left-3 md:hidden">
                <BackButton fallback="/discover" className="ml-0 bg-black/45 backdrop-blur-md hover:bg-black/60" />
              </div>
              <div className="absolute top-[calc(var(--safe-top)+12px)] right-3 md:top-3 md:right-3">
                <IconButton label="More" tone="glass" onClick={() => setMenu(true)}>
                  <EllipsisVertical className="size-5" />
                </IconButton>
              </div>
            </div>

            <div className="px-4 pt-2 md:px-0 md:pt-1">
              <h1 className="text-3xl font-extrabold tracking-tight">
                {target.name}
                {target.age ? <span className="ml-2.5 text-2xl font-medium text-ink-2">{target.age}</span> : null}
              </h1>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-2">
                {target.location ? (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-4" />
                    {target.location}
                  </span>
                ) : null}
                {target.subtitle && target.subtitle !== target.description ? (
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Briefcase className="size-4 shrink-0" />
                    <span className="truncate">{kind === "s" ? target.subtitle : target.subtitle.slice(0, 60)}</span>
                  </span>
                ) : null}
              </div>

              {target.tags.length ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {target.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-2">
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}

              {target.description ? (
                <section className="mt-6">
                  <h2 className="mb-2 text-[13px] font-bold tracking-wide text-ink-2 uppercase">{kind === "s" ? "The scene" : "About"}</h2>
                  <p className="text-[15px] leading-relaxed text-ink">{target.description}</p>
                </section>
              ) : null}

              {kind === "s" && target.opening ? (
                <section className="mt-6 rounded-2xl border border-line bg-surface p-4">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[13px] font-bold tracking-wide text-ink-2 uppercase">
                    <Quote className="size-3.5" /> It starts like this
                  </p>
                  <p className="text-[15px] leading-relaxed text-ink-2 italic">{target.opening.replace(/\*/g, "")}</p>
                </section>
              ) : null}

              <SpicyButton target={target} className="mt-6 md:max-w-sm" />

              <div className="mt-4 hidden md:block md:max-w-sm">{cta}</div>

              {images.length ? (
                <section className="mt-8">
                  <Gallery images={images} name={target.name} />
                </section>
              ) : null}
            </div>
          </div>

          {related.length ? (
            <section className="mt-10 px-4 md:px-0">
              <h2 className="mb-3 text-lg font-bold">More like {target.name}</h2>
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
                {related.map((profile) => (
                  <CharacterCard key={profile.character_id} profile={profile} className="w-[150px] shrink-0 md:w-[172px]" />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-bg via-bg/95 to-transparent px-4 pt-6 pb-[max(16px,env(safe-area-inset-bottom))] md:hidden">
        {cta}
      </div>

      <CharacterMenuSheet open={menu} onClose={() => setMenu(false)} target={target} actions={actions} showProfile={false} />
      <ImageViewer url={viewing} onClose={() => setViewing(null)} />
      {actions.element}
    </div>
  );
}
