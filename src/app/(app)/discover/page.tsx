"use client";

import { LayoutGrid, Layers, Crown, SearchX } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CardGridSkeleton, CharacterCard } from "@/components/features/cards";
import { ContinueStrip } from "@/components/features/continue-strip";
import { ChipRow, SearchField } from "@/components/features/search-field";
import { SwipeDeck } from "@/components/features/swipe-deck";
import { Page } from "@/components/layout/page";
import { Button, IconButton } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty";
import { useCatalogLoader, useProfiles } from "@/hooks/use-catalog-views";
import { useIsMobile } from "@/hooks/use-media";
import { countBy, filterProfiles, VIBE_TAGS } from "@/lib/filters";
import { useAuth, userFirstName } from "@/stores/auth";
import { useCatalog } from "@/stores/catalog";
import { useIsPaid } from "@/stores/plan";

type Mode = "deck" | "grid";
const MODE_KEY = "nexora.discover.mode";

export default function DiscoverPage() {
  useCatalogLoader();
  const status = useCatalog((s) => s.status);
  const error = useCatalog((s) => s.error);
  const load = useCatalog((s) => s.load);
  const profiles = useProfiles();
  const paid = useIsPaid();
  const isMobile = useIsMobile();
  useAuth((s) => s.profile.name);

  const [stored, setStored] = useState<Mode | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [tag, setTag] = useState("");

  useEffect(() => {
    const value = localStorage.getItem(MODE_KEY);
    if (value === "deck" || value === "grid") setStored(value);
  }, []);
  const mode: Mode = stored ?? (isMobile ? "deck" : "grid");
  const setMode = (value: Mode) => {
    setStored(value);
    localStorage.setItem(MODE_KEY, value);
  };

  const categories = useMemo(() => countBy(profiles, (p) => p.category).map(([name]) => name), [profiles]);
  const tags = useMemo(() => {
    const available = new Set(countBy(profiles, (p) => p.tags).map(([name]) => name));
    return VIBE_TAGS.filter((t) => available.has(t));
  }, [profiles]);
  const filtered = useMemo(() => filterProfiles(profiles, { category, tag, query }), [profiles, category, tag, query]);
  const filtering = Boolean(query || category || tag);

  const allChip = (
    <Chip
      active={!category && !tag}
      onClick={() => {
        setCategory("");
        setTag("");
      }}
    >
      All
    </Chip>
  );
  const categoryChips = categories.map((name) => (
    <Chip key={name} active={category === name} onClick={() => setCategory(category === name ? "" : name)}>
      {name}
    </Chip>
  ));
  const tagChips = tags.map((name) => (
    <Chip key={name} active={tag === name} onClick={() => setTag(tag === name ? "" : name)}>
      {name}
    </Chip>
  ));

  return (
    <Page
      title={`Hi, ${userFirstName()}`}
      subtitle="Pick someone to talk to"
      actions={
        <>
          {!paid ? (
            <Link
              href="/plans"
              className="flex h-10 items-center gap-1.5 rounded-full bg-accent/15 px-3.5 text-[13px] font-bold text-accent-soft transition-colors hover:bg-accent/25 md:hidden"
            >
              <Crown className="size-4" />
              Premium
            </Link>
          ) : null}
          <div className="flex rounded-full border border-line bg-surface p-1">
            <IconButton
              label="Swipe view"
              className={mode === "deck" ? "size-8 bg-accent text-white hover:bg-accent" : "size-8 text-ink-3"}
              onClick={() => setMode("deck")}
            >
              <Layers className="size-4" />
            </IconButton>
            <IconButton
              label="Grid view"
              className={mode === "grid" ? "size-8 bg-accent text-white hover:bg-accent" : "size-8 text-ink-3"}
              onClick={() => setMode("grid")}
            >
              <LayoutGrid className="size-4" />
            </IconButton>
          </div>
        </>
      }
      toolbar={
        <div className="space-y-3">
          <SearchField value={query} onChange={setQuery} placeholder="Search by name, city or vibe" className="md:max-w-md" />
          <div className="md:hidden">
            <ChipRow>
              {allChip}
              {categoryChips}
              {tags.length ? <span className="mx-1 my-2 w-px shrink-0 bg-line-strong" aria-hidden /> : null}
              {tagChips}
            </ChipRow>
          </div>
          <div className="hidden space-y-2 md:block">
            <ChipRow>
              {allChip}
              {categoryChips}
            </ChipRow>
            {tags.length ? <ChipRow>{tagChips}</ChipRow> : null}
          </div>
        </div>
      }
      className="pt-3"
    >
      {!filtering && mode === "grid" ? <ContinueStrip /> : null}

      {status === "error" && !profiles.length ? (
        <EmptyState
          title="Could not load characters"
          text={error || "Check your connection and try again."}
          action={<Button onClick={() => load(true)}>Try again</Button>}
        />
      ) : status !== "ready" && !profiles.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          <CardGridSkeleton />
        </div>
      ) : !filtered.length ? (
        <EmptyState
          icon={<SearchX className="size-7" />}
          title="No one matches"
          text="Try a different name or clear the filters."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setCategory("");
                setTag("");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : mode === "deck" ? (
        <SwipeDeck profiles={filtered} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((profile, i) => (
            <CharacterCard key={profile.character_id} profile={profile} priority={i < 6} />
          ))}
        </div>
      )}
    </Page>
  );
}
