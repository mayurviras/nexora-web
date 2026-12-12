import type { ChatKind, ChatListItem, ChatTarget, CustomCharacter, Profile, Scene } from "./types";

export function profileToTarget(p: Profile): ChatTarget {
  return {
    id: p.character_id,
    kind: "c",
    name: p.name,
    image: p.profile_image,
    age: p.age,
    location: p.location,
    subtitle: p.profession || p.category,
    description: p.description,
    tags: p.tags,
    category: p.category,
  };
}

export function sceneOpening(s: Scene, language = ""): string {
  const lang = language.toLowerCase();
  const hinglish = lang === "hi" || lang === "hinglish" || s.speech === "hinglish";
  if (hinglish && s.opening_message_hi) return s.opening_message_hi;
  return s.opening_message || s.opening_message_hi;
}

export function sceneToTarget(s: Scene, language = ""): ChatTarget {
  return {
    id: s.character_id,
    kind: "s",
    name: s.name,
    image: s.profile_image,
    age: s.age,
    location: s.location,
    subtitle: s.relationship,
    description: s.scenario,
    tags: s.tags,
    opening: sceneOpening(s, language),
    category: "Scene",
  };
}

export function customToTarget(c: CustomCharacter): ChatTarget {
  const scene = c.char_type === "scenario";
  return {
    id: c.character_id,
    kind: scene ? "s" : "c",
    name: c.name,
    image: c.profile_image,
    age: c.age,
    location: "",
    subtitle: c.relation,
    description: c.description,
    tags: [c.relation, c.mood, c.personality].filter(Boolean),
    opening: c.opening_message,
    category: "Private",
  };
}

export function chatItemToTarget(item: ChatListItem): ChatTarget {
  return {
    id: item.characterId,
    kind: item.isScene ? "s" : "c",
    name: item.name,
    image: item.image,
    age: 0,
    location: "",
    subtitle: "",
    description: item.description,
    tags: [],
  };
}

export function chatHref(kind: ChatKind, id: string) {
  return `/chats/${kind}/${encodeURIComponent(id)}`;
}
