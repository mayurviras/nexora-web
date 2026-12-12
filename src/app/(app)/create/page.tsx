"use client";

import { Lock, Pencil, Plus, Sparkles, Trash2, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Page } from "@/components/layout/page";
import { usePaywall } from "@/components/plans/paywall";
import { Button } from "@/components/ui/button";
import { CharImage } from "@/components/ui/char-image";
import { Badge } from "@/components/ui/chip";
import { EmptyState, Skeleton } from "@/components/ui/empty";
import { ConfirmDialog } from "@/components/ui/sheet";
import { deleteCustomCharacter } from "@/lib/api";
import { FLIRT_LEVELS } from "@/lib/character-options";
import { chatHref, customToTarget } from "@/lib/targets";
import type { CustomCharacter } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { useBlocked } from "@/stores/blocked";
import { useCatalog } from "@/stores/catalog";
import { useIsPaid } from "@/stores/plan";
import { toast } from "@/stores/ui";

export default function CreatePage() {
  const router = useRouter();
  const paid = useIsPaid();
  const customs = useCatalog((s) => s.customs);
  const loaded = useCatalog((s) => s.customsLoaded);
  const loadCustoms = useCatalog((s) => s.loadCustoms);
  const setCustoms = useCatalog((s) => s.setCustoms);
  const blocked = useBlocked((s) => s.ids);
  const paywall = usePaywall();
  const [removing, setRemoving] = useState<CustomCharacter | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadCustoms();
  }, [loadCustoms]);

  const list = customs.filter((c) => !blocked.has(c.character_id));

  const create = () => {
    if (!paid) paywall.show({ kind: "create" });
    else router.push("/create/new");
  };

  return (
    <Page
      title="My characters"
      subtitle="Characters only you can chat with"
      width="max-w-4xl"
      actions={
        list.length ? (
          <Button size="sm" icon={paid ? <Plus className="size-4" /> : <Lock className="size-4" />} onClick={create}>
            New
          </Button>
        ) : undefined
      }
    >
      {!paid ? (
        <section className="mb-5 flex items-center gap-4 rounded-3xl border border-accent/30 bg-accent/8 p-5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent/20 text-accent-soft">
            <Sparkles className="size-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold">Creating characters is part of every paid plan</p>
            <p className="mt-0.5 text-sm text-ink-2">Choose the look, mood and story. Plans start at ₹99.</p>
          </div>
          <Button size="sm" onClick={() => paywall.show({ kind: "create" })}>
            See plans
          </Button>
        </section>
      ) : null}

      {!loaded ? (
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-[132px]" />
          <Skeleton className="h-[132px]" />
        </div>
      ) : !list.length ? (
        <EmptyState
          icon={<Sparkles className="size-7" />}
          title="Nobody here yet"
          text="Create someone with the personality and story you want. They show up here, just for you."
          action={<Button onClick={create}>Create a character</Button>}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 md:gap-4">
          {list.map((character) => {
            const target = customToTarget(character);
            return (
              <div key={character.character_id} className="flex gap-3.5 rounded-3xl border border-line bg-surface p-3">
                <CharImage src={character.profile_image} alt={character.name} className="aspect-[3/4] w-[92px] shrink-0 rounded-2xl" imgClassName="object-top" />
                <div className="flex min-w-0 flex-1 flex-col py-0.5">
                  <p className="truncate text-base font-bold">
                    {character.name}
                    <span className="ml-1.5 text-sm font-medium text-ink-2">{character.age}</span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge tone="muted">{character.relation}</Badge>
                    <Badge tone="muted">{character.char_type === "scenario" ? "Scene" : "Chat"}</Badge>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-2">{character.description}</p>
                  <p className="mt-1 text-[11px] text-ink-3">{FLIRT_LEVELS.find((l) => l.level === character.flirt_level)?.title}</p>
                  <div className="mt-auto flex items-center gap-2 pt-2.5">
                    <Link href={chatHref(target.kind, character.character_id)} className="flex-1">
                      <Button size="sm" block icon={<MessageCircle className="size-4" />}>
                        Chat
                      </Button>
                    </Link>
                    <Link href={`/create/${encodeURIComponent(character.character_id)}`} aria-label={`Edit ${character.name}`}>
                      <Button size="sm" variant="secondary" className="px-3">
                        <Pencil className="size-4" />
                      </Button>
                    </Link>
                    <Button size="sm" variant="secondary" className="px-3 text-danger" aria-label={`Delete ${character.name}`} onClick={() => setRemoving(character)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        danger
        title={`Delete ${removing?.name ?? "character"}?`}
        text="The character and your chat with them are removed."
        confirmLabel="Delete"
        loading={busy}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          setBusy(true);
          try {
            await deleteCustomCharacter(removing.character_id);
            setCustoms(customs.filter((c) => c.character_id !== removing.character_id));
            toast.success("Character deleted.");
            setRemoving(null);
          } catch (error) {
            toast.error(errorMessage(error, "Could not delete the character."));
          } finally {
            setBusy(false);
          }
        }}
      />
      {paywall.element}
    </Page>
  );
}
