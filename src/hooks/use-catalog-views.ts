"use client";

import { useEffect, useMemo, useState } from "react";
import { orderProfiles, orderScenes, sessionSeed } from "@/lib/order";
import { chatItemToTarget, customToTarget, profileToTarget, sceneToTarget } from "@/lib/targets";
import type { ChatKind, ChatTarget } from "@/lib/types";
import { fetchCharacter } from "@/lib/api";
import { firebaseAuth } from "@/lib/firebase";
import { useAuth } from "@/stores/auth";
import { useBlocked } from "@/stores/blocked";
import { useCatalog } from "@/stores/catalog";
import { useChats } from "@/stores/chats";

export function useCatalogLoader() {
  const status = useCatalog((s) => s.status);
  const load = useCatalog((s) => s.load);
  useEffect(() => {
    if (status === "idle") load();
  }, [status, load]);
}

export function useProfiles() {
  const profiles = useCatalog((s) => s.profiles);
  const language = useCatalog((s) => s.language);
  const blocked = useBlocked((s) => s.ids);
  return useMemo(() => {
    const seed = sessionSeed();
    return orderProfiles(profiles, language, seed).filter((p) => !blocked.has(p.character_id));
  }, [profiles, language, blocked]);
}

export function useScenes() {
  const scenes = useCatalog((s) => s.scenes);
  const language = useCatalog((s) => s.language);
  const blocked = useBlocked((s) => s.ids);
  return useMemo(() => {
    const seed = sessionSeed();
    return orderScenes(scenes, language, seed).filter((s) => !blocked.has(s.character_id));
  }, [scenes, language, blocked]);
}

/** Resolves a chat target from the catalog, the user's own characters, or the chat list. */
export function useTarget(kind: ChatKind, id: string): { target: ChatTarget | null; loading: boolean } {
  const profiles = useCatalog((s) => s.profiles);
  const scenes = useCatalog((s) => s.scenes);
  const customs = useCatalog((s) => s.customs);
  const customsLoaded = useCatalog((s) => s.customsLoaded);
  const loadCustoms = useCatalog((s) => s.loadCustoms);
  const language = useCatalog((s) => s.language);
  const chats = useChats((s) => s.items);
  const signedIn = Boolean(useAuth((s) => s.user));
  const [fetched, setFetched] = useState<ChatTarget | null>(null);
  const [fetching, setFetching] = useState(false);

  const found = useMemo(() => {
    if (kind === "s") {
      const scene = scenes.find((s) => s.character_id === id);
      if (scene) return sceneToTarget(scene, language);
    } else {
      const profile = profiles.find((p) => p.character_id === id);
      if (profile) return profileToTarget(profile);
    }
    const custom = customs.find((c) => c.character_id === id);
    if (custom) return customToTarget(custom);
    return null;
  }, [kind, id, profiles, scenes, customs, language]);

  const fromChats = useMemo(() => {
    const item = chats.find((c) => c.characterId === id && c.isScene === (kind === "s"));
    return item ? chatItemToTarget(item) : null;
  }, [chats, id, kind]);

  const isCustomId = id.startsWith("UC");
  useEffect(() => {
    if (isCustomId && !customsLoaded && signedIn) loadCustoms();
  }, [isCustomId, customsLoaded, loadCustoms, signedIn]);

  useEffect(() => {
    if (found || kind !== "c" || fetched?.id === id) return;
    if (!signedIn && !firebaseAuth().currentUser) return;
    let live = true;
    setFetching(true);
    fetchCharacter(id)
      .then((p) => live && setFetched(profileToTarget(p)))
      .catch(() => {})
      .finally(() => live && setFetching(false));
    return () => {
      live = false;
    };
  }, [found, kind, id, fetched?.id, signedIn]);

  const target = found ?? (fetched?.id === id ? fetched : null) ?? fromChats;
  const loading = !target && (fetching || (isCustomId && !customsLoaded) || useCatalog.getState().status === "loading");
  return { target, loading };
}
