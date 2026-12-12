"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CharacterForm } from "@/components/create/character-form";
import { Page } from "@/components/layout/page";
import { useIsPaid, usePlan } from "@/stores/plan";

export default function NewCharacterPage() {
  const router = useRouter();
  const paid = useIsPaid();
  const loaded = usePlan((s) => s.loaded);
  useEffect(() => {
    if (loaded && !paid) router.replace("/create");
  }, [loaded, paid, router]);
  return (
    <Page title="New character" back="/create" enter="push" width="max-w-2xl">
      <CharacterForm />
    </Page>
  );
}
