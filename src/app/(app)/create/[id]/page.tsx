"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import { CharacterForm } from "@/components/create/character-form";
import { Page } from "@/components/layout/page";
import { CenterSpinner } from "@/components/ui/spinner";
import { EmptyState } from "@/components/ui/empty";
import { useCatalog } from "@/stores/catalog";

export default function EditCharacterPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id);
  const customs = useCatalog((s) => s.customs);
  const loaded = useCatalog((s) => s.customsLoaded);
  const loadCustoms = useCatalog((s) => s.loadCustoms);
  useEffect(() => {
    loadCustoms();
  }, [loadCustoms]);
  const existing = customs.find((c) => c.character_id === id);

  return (
    <Page title="Edit character" back="/create" enter="push" width="max-w-2xl">
      {!loaded ? <CenterSpinner /> : existing ? <CharacterForm key={id} initial={existing} /> : <EmptyState title="Character not found" />}
    </Page>
  );
}
