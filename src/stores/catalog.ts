import { doc, getDoc } from "firebase/firestore";
import { create } from "zustand";
import { fetchProfiles, fetchScenes, listCustomCharacters } from "@/lib/api";
import { db } from "@/lib/firebase";
import { loadImageHost } from "@/lib/images";
import type { CustomCharacter, Profile, Scene } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

const CACHE_KEY = "nexora.catalog.v2";
const CACHE_TTL = 6 * 60 * 60 * 1000;

interface CatalogState {
  profiles: Profile[];
  scenes: Scene[];
  customs: CustomCharacter[];
  customsLoaded: boolean;
  status: "idle" | "loading" | "ready" | "error";
  error: string;
  language: string;
  setLanguage(code: string): void;
  load(force?: boolean): Promise<void>;
  loadCustoms(force?: boolean): Promise<void>;
  setCustoms(list: CustomCharacter[]): void;
  reset(): void;
}

let inflight: Promise<void> | null = null;

function readCache(): { profiles: Profile[]; scenes: Scene[]; at: number } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useCatalog = create<CatalogState>((set, get) => ({
  profiles: [],
  scenes: [],
  customs: [],
  customsLoaded: false,
  status: "idle",
  error: "",
  language: "",
  setLanguage: (language) => set((s) => (s.language === language ? s : { language })),

  async load(force = false) {
    if (inflight) return inflight;
    const cached = readCache();
    if (!force && get().status === "idle" && cached?.profiles?.length) {
      // Show last visit's list at once, then refresh quietly.
      set({ profiles: cached.profiles, scenes: cached.scenes ?? [], status: "ready" });
      if (Date.now() - cached.at < CACHE_TTL) return;
    }
    if (get().status !== "ready") set({ status: "loading", error: "" });
    inflight = (async () => {
      try {
        void loadImageHost(async () => {
          const snap = await getDoc(doc(db(), "internal_url", "image_url"));
          const host = snap.data()?.host;
          return typeof host === "string" ? host : null;
        });
        const [profiles, scenes] = await Promise.all([fetchProfiles(), fetchScenes().catch(() => get().scenes)]);
        set({ profiles, scenes, status: "ready", error: "" });
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ profiles, scenes, at: Date.now() }));
        } catch {}
      } catch (error) {
        if (get().profiles.length) set({ status: "ready" });
        else set({ status: "error", error: errorMessage(error, "Could not load characters.") });
      } finally {
        inflight = null;
      }
    })();
    return inflight;
  },

  async loadCustoms(force = false) {
    if (get().customsLoaded && !force) return;
    try {
      const customs = await listCustomCharacters();
      set({ customs, customsLoaded: true });
    } catch {
      set({ customsLoaded: true });
    }
  },

  setCustoms: (customs) => set({ customs, customsLoaded: true }),

  reset: () => {
    inflight = null;
    set({ profiles: [], scenes: [], customs: [], customsLoaded: false, status: "idle", error: "" });
  },
}));
