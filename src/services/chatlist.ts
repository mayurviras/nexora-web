import { Timestamp, doc, runTransaction } from "firebase/firestore";
import { db, firebaseAuth } from "@/lib/firebase";
import type { ChatKind } from "@/lib/types";
import { useChats } from "@/stores/chats";
import { useThreads } from "@/stores/threads";

interface EntryDefaults {
  name: string;
  image: string;
  description: string;
}

/** Updates (or creates) one row of chat_list / scenario_chat_list. The Node service keeps these fields. */
export async function patchChatEntry(
  kind: ChatKind,
  characterId: string,
  patch: Record<string, unknown>,
  defaults: EntryDefaults,
) {
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error("Sign in first.");
  const field = kind === "s" ? "scenario_chat_list" : "chat_list";
  const ref = doc(db(), "users", user.uid);
  await runTransaction(db(), async (tx) => {
    const snap = await tx.get(ref);
    const list: Record<string, unknown>[] = Array.isArray(snap.data()?.[field]) ? [...snap.data()![field]] : [];
    const index = list.findIndex((item) => item.character_id === characterId);
    if (index >= 0) {
      list[index] = { ...list[index], ...patch };
    } else {
      list.push({
        character_id: characterId,
        character_name: defaults.name,
        character_profile_image: defaults.image,
        last_message: "",
        last_message_time: Timestamp.now(),
        description: defaults.description,
        unread: false,
        ...patch,
      });
    }
    tx.set(ref, { [field]: list }, { merge: true });
  });
}

/** Deletes the history on the server, then drops the row from the chat list (same as the app). */
export async function deleteConversation(kind: ChatKind, characterId: string) {
  await useThreads.getState().clear(kind, characterId);
  const user = firebaseAuth().currentUser;
  if (!user) return;
  const field = kind === "s" ? "scenario_chat_list" : "chat_list";
  const ref = doc(db(), "users", user.uid);
  await runTransaction(db(), async (tx) => {
    const snap = await tx.get(ref);
    const list: Record<string, unknown>[] = Array.isArray(snap.data()?.[field]) ? snap.data()![field] : [];
    const next = list.filter((item) => item.character_id !== characterId);
    if (next.length !== list.length) tx.set(ref, { [field]: next }, { merge: true });
  });
}
