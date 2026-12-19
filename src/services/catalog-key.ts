import { doc, getDoc } from "firebase/firestore";
import { API_URL } from "@/lib/config";
import { db } from "@/lib/firebase";

const CACHE_KEY = "nexora.catalog.browse_key";

interface CachedKey {
  apiKey: string;
  expiresAt: number;
}

let memory: CachedKey | null = null;
let pending: Promise<string> | null = null;

function readCache(): CachedKey | null {
  if (memory?.apiKey && memory.expiresAt > Date.now()) return memory;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedKey;
    if (parsed?.apiKey && parsed.expiresAt > Date.now()) {
      memory = parsed;
      return parsed;
    }
  } catch {}
  return null;
}

function writeCache(value: CachedKey) {
  memory = value;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(value));
  } catch {}
}

function fromFirestoreData(data: Record<string, unknown> | undefined): CachedKey | null {
  const apiKey = typeof data?.api_key === "string" ? data.api_key.trim() : "";
  if (!apiKey) return null;
  const expiresRaw = data?.expires_at as { toMillis?: () => number } | number | undefined;
  const expiresAt =
    expiresRaw && typeof expiresRaw === "object" && typeof expiresRaw.toMillis === "function"
      ? expiresRaw.toMillis()
      : typeof expiresRaw === "number"
        ? expiresRaw
        : Date.now() + 3 * 24 * 60 * 60 * 1000;
  return { apiKey, expiresAt };
}

async function fetchFromFirestore(): Promise<CachedKey | null> {
  const snap = await getDoc(doc(db(), "global_settings", "catalog_api_key"));
  return fromFirestoreData(snap.data() as Record<string, unknown> | undefined);
}

async function fetchFromNode(): Promise<CachedKey | null> {
  const response = await fetch(`${API_URL}/catalog/browse-key`);
  if (!response.ok) return null;
  const payload = (await response.json()) as { data?: { api_key?: string; expires_at?: number } };
  const apiKey = payload.data?.api_key?.trim() || "";
  if (!apiKey) return null;
  return { apiKey, expiresAt: Number(payload.data?.expires_at) || Date.now() + 60 * 60 * 1000 };
}

/** Rotating browse key used only for mix_profiles and scenarios when the visitor is signed out. */
export async function catalogBrowseKey(force = false): Promise<string> {
  if (!force) {
    const cached = readCache();
    if (cached) return cached.apiKey;
  }
  pending ??= (async () => {
    const found = (await fetchFromFirestore().catch(() => null)) || (await fetchFromNode().catch(() => null));
    if (!found?.apiKey) throw new Error("Could not load the catalog browse key.");
    writeCache(found);
    return found.apiKey;
  })().finally(() => {
    pending = null;
  });
  return pending;
}

export function clearCatalogBrowseKey() {
  memory = null;
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {}
}
