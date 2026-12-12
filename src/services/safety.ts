import {
  FieldPath,
  addDoc,
  collection,
  deleteField,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, firebaseAuth } from "@/lib/firebase";

function uid(): string {
  const id = firebaseAuth().currentUser?.uid;
  if (!id) throw new Error("Sign in first.");
  return id;
}

export async function blockCharacter(characterId: string, name: string, imageUrl: string) {
  const id = characterId.trim();
  if (!id) return;
  await setDoc(
    doc(db(), "users", uid()),
    {
      blockedCharacters: {
        [id]: { name: name.trim() || "Character", imageUrl, blockedAt: serverTimestamp() },
      },
    },
    { merge: true },
  );
}

export async function unblockCharacter(characterId: string) {
  await updateDoc(doc(db(), "users", uid()), new FieldPath("blockedCharacters", characterId), deleteField());
}

export async function reportMessage(input: {
  characterId: string;
  characterName: string;
  message: string;
  options: string[];
  comment: string;
}): Promise<string> {
  const ref = await addDoc(collection(db(), "reported-messages"), {
    user_id: uid(),
    char_id: input.characterId,
    character_name: input.characterName,
    message: input.message,
    selected_options: input.options,
    comment: input.comment,
    status: "open",
    ticket_type: "message",
    source: "web",
    timestamp: serverTimestamp(),
  });
  return ref.id;
}

export async function reportCharacter(input: {
  characterId: string;
  characterName: string;
  options: string[];
  comment: string;
}): Promise<string> {
  const ref = await addDoc(collection(db(), "reported-charecters"), {
    user_id: uid(),
    char_id: input.characterId,
    character_name: input.characterName,
    selected_options: input.options,
    comment: input.comment,
    status: "open",
    ticket_type: "character",
    source: "web",
    timestamp: serverTimestamp(),
  });
  return ref.id;
}

export async function submitSupportTicket(title: string, description: string) {
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error("Sign in to submit a support ticket.");
  await addDoc(collection(db(), "support_tickets"), {
    userId: user.uid,
    userEmail: user.email ?? "No email",
    title: title.trim(),
    description: description.trim(),
    status: "open",
    source: "web",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export interface Ticket {
  id: string;
  kind: string;
  title: string;
  detail: string;
  status: string;
  createdAt: number;
}

function millis(value: unknown): number {
  if (value && typeof (value as { toMillis?: () => number }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export async function loadTickets(): Promise<Ticket[]> {
  const id = uid();
  const [messages, characters, support] = await Promise.all([
    getDocs(query(collection(db(), "reported-messages"), where("user_id", "==", id))),
    getDocs(query(collection(db(), "reported-charecters"), where("user_id", "==", id))),
    getDocs(query(collection(db(), "support_tickets"), where("userId", "==", id))),
  ]);
  const rows: Ticket[] = [];
  messages.forEach((d) => {
    const v = d.data();
    rows.push({
      id: d.id,
      kind: "Message report",
      title: String(v.character_name || v.char_id || "Character"),
      detail: String(v.message || "Reported message"),
      status: String(v.status || "open"),
      createdAt: millis(v.timestamp),
    });
  });
  characters.forEach((d) => {
    const v = d.data();
    rows.push({
      id: d.id,
      kind: "Character report",
      title: String(v.character_name || v.char_id || "Character"),
      detail: ((v.selected_options as string[]) || []).join(", ") || "Reported character",
      status: String(v.status || "open"),
      createdAt: millis(v.timestamp),
    });
  });
  support.forEach((d) => {
    const v = d.data();
    rows.push({
      id: d.id,
      kind: "Support ticket",
      title: String(v.title || "Support ticket"),
      detail: String(v.description || ""),
      status: String(v.status || "open"),
      createdAt: millis(v.createdAt),
    });
  });
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}
