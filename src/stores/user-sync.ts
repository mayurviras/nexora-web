import { Timestamp, doc, onSnapshot, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { imageHostReady, loadImageHost } from "@/lib/images";
import { recoverPendingPurchase } from "@/services/billing";
import { ensurePaidProductsLoaded } from "@/services/paid-products";
import type { BlockedCharacter, ChatListItem, UserProfileDoc } from "@/lib/types";
import { useAuth } from "./auth";
import { useBlocked } from "./blocked";
import { useChats } from "./chats";
import { parseSubscription, usePlan } from "./plan";
import { useCatalog } from "./catalog";

function ms(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof (value as { toMillis?: () => number }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function mapChats(list: unknown, isScene: boolean): ChatListItem[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      characterId: String(item.character_id ?? ""),
      name: String(item.character_name ?? ""),
      image: String(item.character_profile_image ?? ""),
      lastMessage: String(item.last_message ?? ""),
      description: String(item.description ?? ""),
      time: ms(item.last_message_time) || Date.now(),
      unread: item.unread === true,
      spicy: item.privet_adult_mode === true && !(ms(item.privet_adult_expiry) > 0 && ms(item.privet_adult_expiry) < Date.now()),
      isScene,
    }))
    .filter((item) => item.characterId);
}

function mapBlocked(raw: unknown): BlockedCharacter[] {
  if (!raw || typeof raw !== "object") return [];
  return Object.entries(raw as Record<string, Record<string, unknown>>)
    .filter(([, value]) => value && typeof value === "object")
    .map(([id, value]) => ({
      characterId: id,
      name: String(value.name ?? "Character"),
      imageUrl: String(value.imageUrl ?? ""),
      blockedAt: ms(value.blockedAt),
    }))
    .sort((a, b) => b.blockedAt - a.blockedAt);
}

function pickProfile(data: Record<string, unknown>): UserProfileDoc {
  return {
    name: typeof data.name === "string" ? data.name : undefined,
    email: typeof data.email === "string" ? data.email : undefined,
    dateOfBirth: typeof data.dateOfBirth === "string" ? data.dateOfBirth : undefined,
    isProfileComplete: data.isProfileComplete === true,
    ageVerified: data.ageVerified === true,
    preferred_language: typeof data.preferred_language === "string" ? data.preferred_language : undefined,
    preferred_language_name: typeof data.preferred_language_name === "string" ? data.preferred_language_name : undefined,
    country: typeof data.country === "string" ? data.country : undefined,
    profilePhotoUrl: typeof data.profilePhotoUrl === "string" ? data.profilePhotoUrl : undefined,
  };
}

let stop: (() => void) | null = null;
let recovered = false;

/** One live listener on users/{uid} feeds profile, chat list, plan and blocked characters. */
export function startUserSync(uid: string) {
  stopUserSync();
  const userRef = doc(db(), "users", uid);
  void ensurePaidProductsLoaded();

  // Image host first, so thumbnails in the chat list never flash a broken path.
  loadImageHost(async () => {
    const snap = await getDoc(doc(db(), "internal_url", "image_url"));
    const host = snap.data()?.host;
    return typeof host === "string" ? host : null;
  });

  stop = onSnapshot(
    userRef,
    async (snap) => {
      await imageHostReady();
      const data = (snap.data() ?? {}) as Record<string, unknown>;
      const profile = pickProfile(data);
      const complete = profile.isProfileComplete && profile.ageVerified;
      useAuth.getState().setProfile(profile, complete ? "ready" : "needs-setup");

      const chats = mapChats(data.chat_list, false);
      const scenes = mapChats(data.scenario_chat_list, true);
      useChats.getState().set([...chats, ...scenes].sort((a, b) => b.time - a.time));
      usePlan.getState().set(parseSubscription(data.subscription));
      useBlocked.getState().set(mapBlocked(data.blockedCharacters));
      useCatalog.getState().setLanguage(profile.preferred_language ?? "");

      if (complete && !recovered) {
        recovered = true;
        recoverPendingPurchase();
      }
    },
    (error) => {
      useAuth.getState().setStatus("error", error.message);
    },
  );
}

export function stopUserSync() {
  stop?.();
  stop = null;
  recovered = false;
  useChats.getState().reset();
  usePlan.getState().reset();
  useBlocked.getState().reset();
}
