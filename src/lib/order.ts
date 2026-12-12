import type { Profile, Scene } from "./types";
import { INDIAN_LANGUAGES, WESTERN_LANGUAGES } from "./languages";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sessionSeed(): number {
  try {
    const stored = sessionStorage.getItem("nexora.seed");
    if (stored) return Number(stored);
    const seed = Math.floor(Math.random() * 2 ** 31);
    sessionStorage.setItem("nexora.seed", String(seed));
    return seed;
  } catch {
    return 1;
  }
}

export function seededShuffle<T>(items: T[], seed: number): T[] {
  const random = mulberry32(seed);
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

type Priority = "western" | "indian" | "";

export function languagePriority(code: string): Priority {
  const value = code.toLowerCase();
  if (WESTERN_LANGUAGES.has(value)) return "western";
  if (INDIAN_LANGUAGES.has(value)) return "indian";
  return "";
}

const WESTERN_CATEGORIES = new Set(["american", "russian", "european"]);

/** Same list order the app uses: the group that fits the user's language first, each group shuffled. */
export function orderProfiles(profiles: Profile[], language: string, seed: number): Profile[] {
  const priority = languagePriority(language);
  const shuffled = seededShuffle(profiles, seed);
  if (!priority) return shuffled;
  const preferred = priority === "indian" ? new Set(["indian"]) : WESTERN_CATEGORIES;
  const first: Profile[] = [];
  const rest: Profile[] = [];
  for (const profile of shuffled) {
    (preferred.has(profile.category.toLowerCase().trim()) ? first : rest).push(profile);
  }
  return [...first, ...rest];
}

export function orderScenes(scenes: Scene[], language: string, seed: number): Scene[] {
  const priority = languagePriority(language);
  const shuffled = seededShuffle(scenes, seed);
  if (!priority) return shuffled;
  const indian = shuffled.filter((s) => s.audience.toLowerCase().trim() === "indian");
  const abroad = shuffled.filter((s) => s.audience.toLowerCase().trim() !== "indian");
  return priority === "indian" ? [...indian, ...abroad] : [...abroad, ...indian];
}
