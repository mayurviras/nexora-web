"use client";

import { SearchX } from "lucide-react";
import { useMemo, useState } from "react";
import { SceneCard, SceneListSkeleton } from "@/components/features/cards";
import { ChipRow, SearchField } from "@/components/features/search-field";
import { Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty";
import { useCatalogLoader, useScenes } from "@/hooks/use-catalog-views";
import { countBy, filterScenes, type SceneFilter } from "@/lib/filters";
import { useCatalog } from "@/stores/catalog";

const HEATS = ["Normal", "Bold", "Dirty"];

export default function ScenesPage() {
  useCatalogLoader();
  const status = useCatalog((s) => s.status);
  const load = useCatalog((s) => s.load);
  const scenes = useScenes();
  const [filter, setFilter] = useState<SceneFilter>({ audience: "", relationship: "", heat: "", query: "" });
  const patch = (next: Partial<SceneFilter>) => setFilter((f) => ({ ...f, ...next }));

  const relationships = useMemo(() => countBy(scenes, (s) => s.relationship).slice(0, 10).map(([name]) => name), [scenes]);
  const filtered = useMemo(() => filterScenes(scenes, filter), [scenes, filter]);
  const reset = () => setFilter({ audience: "", relationship: "", heat: "", query: "" });

  return (
    <Page
      title="Scenes"
      subtitle="Step into a story and play it out"
      toolbar={
        <div className="space-y-3">
          <SearchField value={filter.query} onChange={(query) => patch({ query })} placeholder="Search scenes" className="md:max-w-md" />
          <ChipRow>
            <Chip active={!filter.audience} onClick={() => patch({ audience: "" })}>
              All
            </Chip>
            <Chip active={filter.audience === "indian"} onClick={() => patch({ audience: "indian" })}>
              India
            </Chip>
            <Chip active={filter.audience === "abroad"} onClick={() => patch({ audience: "abroad" })}>
              Abroad
            </Chip>
            <span className="mx-1 my-2 w-px shrink-0 bg-line-strong" aria-hidden />
            {HEATS.map((heat) => (
              <Chip key={heat} active={filter.heat === heat} onClick={() => patch({ heat: filter.heat === heat ? "" : heat })}>
                {heat}
              </Chip>
            ))}
          </ChipRow>
          <ChipRow>
            {relationships.map((name) => (
              <Chip
                key={name}
                active={filter.relationship === name}
                onClick={() => patch({ relationship: filter.relationship === name ? "" : name })}
              >
                {name}
              </Chip>
            ))}
          </ChipRow>
        </div>
      }
      className="pt-3"
    >
      {status === "error" && !scenes.length ? (
        <EmptyState
          title="Could not load scenes"
          text="Check your connection and try again."
          action={<Button onClick={() => load(true)}>Try again</Button>}
        />
      ) : status !== "ready" && !scenes.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          <SceneListSkeleton />
        </div>
      ) : !filtered.length ? (
        <EmptyState
          icon={<SearchX className="size-7" />}
          title="No scenes found"
          text="Try another filter."
          action={
            <Button variant="secondary" onClick={reset}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 md:gap-4 lg:grid-cols-2">
          {filtered.map((scene, i) => (
            <SceneCard key={scene.character_id} scene={scene} priority={i < 4} />
          ))}
        </div>
      )}
    </Page>
  );
}
