import type { Profile, Scene } from "./types";

export function matchesQuery(parts: Array<string | string[] | undefined>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return parts.some((part) => (Array.isArray(part) ? part.join(" ") : part ?? "").toLowerCase().includes(q));
}

export interface ProfileFilter {
  category: string;
  tag: string;
  query: string;
}

export function filterProfiles(list: Profile[], f: ProfileFilter): Profile[] {
  return list.filter(
    (p) =>
      (!f.category || p.category === f.category) &&
      (!f.tag || p.tags.some((t) => t.toLowerCase() === f.tag.toLowerCase())) &&
      matchesQuery([p.name, p.location, p.profession, p.tags, p.category], f.query),
  );
}

export interface SceneFilter {
  audience: "" | "indian" | "abroad";
  relationship: string;
  heat: string;
  query: string;
}

export function filterScenes(list: Scene[], f: SceneFilter): Scene[] {
  return list.filter((s) => {
    const indian = s.audience.toLowerCase().trim() === "indian";
    if (f.audience === "indian" && !indian) return false;
    if (f.audience === "abroad" && indian) return false;
    if (f.relationship && s.relationship !== f.relationship) return false;
    if (f.heat && s.heat !== f.heat) return false;
    return matchesQuery([s.name, s.location, s.relationship, s.scenario, s.tags], f.query);
  });
}

export function countBy<T>(list: T[], pick: (item: T) => string | string[]): Array<[string, number]> {
  const map = new Map<string, number>();
  for (const item of list) {
    const value = pick(item);
    for (const key of Array.isArray(value) ? value : [value]) {
      const clean = key.trim();
      if (clean) map.set(clean, (map.get(clean) ?? 0) + 1);
    }
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

/** Vibe tags worth showing as quick filters. */
export const VIBE_TAGS = ["Flirty", "Romantic", "Emotional", "Lonely", "Naughty", "Bold", "Hot", "Wild", "Housewife"];
