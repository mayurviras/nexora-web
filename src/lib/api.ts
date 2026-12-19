import { API_URL } from "./config";
import { firebaseAuth } from "./firebase";
import { toNumber, toStringArray } from "./utils";
import type { ChatMessage, CustomCharacter, Profile, Scene } from "./types";
import { catalogBrowseKey, clearCatalogBrowseKey } from "@/services/catalog-key";

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

async function token(force = false): Promise<string> {
  const user = firebaseAuth().currentUser;
  if (!user) throw new ApiError("Sign in to continue.", 401, "missing_token");
  return user.getIdToken(force);
}

async function request<T = unknown>(path: string, options: RequestOptions = {}, retried = false): Promise<T> {
  const { method = "GET", body, signal } = options;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${await token(retried)}`,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    if (error instanceof ApiError) throw error;
    throw new ApiError("Could not reach Nexora. Check your connection and try again.", 0, "network");
  }

  if (response.status === 401 && !retried) return request<T>(path, options, true);

  const raw = await response.text();
  let payload: Record<string, unknown> = {};
  try {
    payload = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    payload = {};
  }
  if (!response.ok) {
    const message =
      (typeof payload.message === "string" && payload.message) ||
      (typeof payload.detail === "string" && payload.detail) ||
      (response.status === 404 ? "Not found." : "Something went wrong. Please try again.");
    throw new ApiError(message, response.status, typeof payload.error === "string" ? payload.error : undefined);
  }
  return payload as T;
}

async function catalogHeaders(retried: boolean): Promise<Record<string, string>> {
  const user = firebaseAuth().currentUser;
  if (user) return { Authorization: `Bearer ${await user.getIdToken(retried)}` };
  return { "X-API-KEY": await catalogBrowseKey(retried) };
}

/** Catalog lists: Firebase token when signed in, rotating browse key when signed out. */
async function catalogRequest<T = unknown>(path: string, retried = false): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...(await catalogHeaders(retried)),
      },
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("Could not reach Nexora. Check your connection and try again.", 0, "network");
  }

  if (response.status === 401 && !retried) {
    if (!firebaseAuth().currentUser) clearCatalogBrowseKey();
    return catalogRequest<T>(path, true);
  }

  const raw = await response.text();
  let payload: Record<string, unknown> = {};
  try {
    payload = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    payload = {};
  }
  if (!response.ok) {
    const message =
      (typeof payload.message === "string" && payload.message) ||
      (typeof payload.detail === "string" && payload.detail) ||
      (response.status === 404 ? "Not found." : "Something went wrong. Please try again.");
    throw new ApiError(message, response.status, typeof payload.error === "string" ? payload.error : undefined);
  }
  return payload as T;
}

/* -------------------------------------------------------------------------- */
/* Normalizers                                                                 */
/* -------------------------------------------------------------------------- */

function str(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export function normalizeProfile(raw: Record<string, unknown>): Profile {
  return {
    character_id: str(raw.character_id),
    name: str(raw.name),
    age: toNumber(raw.age),
    location: str(raw.location),
    profession: str(raw.profession),
    description: str(raw.description),
    category: str(raw.category),
    tags: toStringArray(raw.tags),
    profile_image: str(raw.profile_image),
    other_images: toStringArray(raw.other_images),
    moods: toStringArray(raw.moods),
  };
}

export function normalizeScene(raw: Record<string, unknown>): Scene {
  return {
    character_id: str(raw.character_id),
    name: str(raw.name),
    age: toNumber(raw.age),
    location: str(raw.location),
    relationship: str(raw.relationship),
    heat: str(raw.heat),
    tags: toStringArray(raw.tags),
    profile_image: str(raw.profile_image),
    scenario: str(raw.scenario),
    opening_message: str(raw.opening_message),
    opening_message_hi: str(raw.opening_message_hi),
    audience: str(raw.audience),
    speech: str(raw.speech),
    gender: str(raw.gender),
  };
}

export function normalizeCustom(raw: Record<string, unknown>): CustomCharacter {
  const speech = str(raw.speech);
  const hi = str(raw.opening_message_hi);
  const en = str(raw.opening_message);
  const type = str(raw.char_type) || (raw.is_scenario === true ? "scenario" : "roleplay");
  const flirt = toNumber(raw.flirt_level, 1);
  const gender = str(raw.gender).toLowerCase();
  return {
    character_id: str(raw.character_id),
    name: str(raw.name),
    age: toNumber(raw.age),
    relation: str(raw.relation) || str(raw.relationship),
    char_type: type === "scenario" ? "scenario" : "roleplay",
    description: str(raw.description) || str(raw.scenario),
    mood: str(raw.mood),
    personality: str(raw.personality),
    gender: gender === "male" || gender === "man" ? "Male" : gender === "trans" ? "Trans" : "Female",
    flirt_level: Math.min(6, Math.max(1, flirt)),
    profile_image: str(raw.profile_image),
    opening_message: speech === "hinglish" && hi ? hi : en,
  };
}

function toSeconds(value: unknown): number {
  if (typeof value === "number") return value;
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    const seconds = v._seconds ?? v.seconds;
    if (typeof seconds === "number") return seconds;
  }
  return Date.now() / 1000;
}

let messageSeq = 0;
export function nextMessageId(): string {
  messageSeq += 1;
  return `m${Date.now().toString(36)}${messageSeq}`;
}

export function normalizeMessage(raw: Record<string, unknown>): ChatMessage {
  return {
    id: nextMessageId(),
    role: raw.role === "user" ? "user" : "assistant",
    content: str(raw.content),
    timestamp: toSeconds(raw.timestamp),
    imageUrl: str(raw.msg_image_url) || undefined,
    gifUrl: str(raw.msg_gif_url) || undefined,
  };
}

/* -------------------------------------------------------------------------- */
/* Catalog                                                                     */
/* -------------------------------------------------------------------------- */

export async function fetchProfiles(): Promise<Profile[]> {
  const res = await catalogRequest<{ data?: Record<string, unknown>[] }>("/mix_profiles");
  return (res.data ?? []).map(normalizeProfile).filter((p) => p.character_id);
}

export async function fetchScenes(): Promise<Scene[]> {
  const res = await catalogRequest<{ data?: Record<string, unknown>[] }>("/scenarios");
  return (res.data ?? []).map(normalizeScene).filter((s) => s.character_id);
}

export async function fetchCharacter(id: string): Promise<Profile> {
  const res = await request<{ data: Record<string, unknown> }>(`/character/${encodeURIComponent(id)}`);
  return normalizeProfile(res.data);
}

export async function fetchCharacterImages(id: string): Promise<string[]> {
  try {
    const res = await request<{ data?: string[] }>("/character/images", { method: "POST", body: { char_id: id } });
    return toStringArray(res.data);
  } catch {
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/* Chat                                                                        */
/* -------------------------------------------------------------------------- */

export interface ChatFollowup {
  delayMs: number;
  text: string;
}

export interface ChatReply {
  reply: string;
  mood?: string;
  imageUrl?: string;
  gifUrl?: string;
  opening?: string;
  followups?: ChatFollowup[];
}

export interface ChatSendOptions {
  spicyJustTurnedOff?: boolean;
  lastMessage?: boolean;
}

function toFollowups(raw: unknown): ChatFollowup[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const items = raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const row = item as Record<string, unknown>;
      const text = str(row.text).trim();
      const delay = typeof row.delay_ms === "number" ? row.delay_ms : Number(row.delay_ms);
      if (!text) return null;
      return { delayMs: Number.isFinite(delay) && delay > 0 ? delay : 2500, text };
    })
    .filter((item): item is ChatFollowup => Boolean(item));
  return items.length ? items : undefined;
}

function toReply(raw: Record<string, unknown>): ChatReply {
  return {
    reply: str(raw.reply),
    mood: str(raw.mood) || undefined,
    imageUrl: str(raw.msg_image_url) || undefined,
    gifUrl: str(raw.msg_gif_url) || undefined,
    opening: str(raw.opening).trim() || undefined,
    followups: toFollowups(raw.followups),
  };
}

export async function getHistory(
  userId: string,
  characterId: string,
  before?: number,
  beforeId?: number,
): Promise<{ messages: ChatMessage[]; hasMore: boolean; nextBefore: number | null; nextBeforeId: number | null }> {
  try {
    const params = new URLSearchParams({ limit: "80" });
    if (typeof before === "number") params.set("before", String(before));
    if (typeof beforeId === "number") params.set("before_id", String(beforeId));
    const res = await request<{
      messages?: Record<string, unknown>[];
      has_more?: boolean;
      next_before?: number | null;
      next_before_id?: number | null;
    }>(`/user/${encodeURIComponent(userId)}/character/${encodeURIComponent(characterId)}/history?${params}`);
    return {
      messages: (res.messages ?? []).map(normalizeMessage).filter((m) => m.content || m.imageUrl || m.gifUrl),
      hasMore: Boolean(res.has_more),
      nextBefore: typeof res.next_before === "number" ? res.next_before : null,
      nextBeforeId: typeof res.next_before_id === "number" ? res.next_before_id : null,
    };
  } catch (error) {
    // A character nobody has talked to yet has no history to show.
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      return { messages: [], hasMore: false, nextBefore: null, nextBeforeId: null };
    }
    throw error;
  }
}

export async function sendChat(
  userId: string,
  characterId: string,
  message: string,
  options: ChatSendOptions = {},
): Promise<ChatReply> {
  const res = await request<Record<string, unknown>>("/chat", {
    method: "POST",
    body: {
      character_id: characterId,
      message,
      user_id: userId,
      ...(options.spicyJustTurnedOff ? { spicy_just_turned_off: true } : {}),
      ...(options.lastMessage ? { last_message: true } : {}),
    },
  });
  return toReply(res);
}

export async function startScene(characterId: string): Promise<ChatMessage[]> {
  const res = await request<{ data?: { messages?: Record<string, unknown>[] } }>("/scenario/start", {
    method: "POST",
    body: { character_id: characterId },
  });
  return (res.data?.messages ?? []).map(normalizeMessage);
}

export async function sendScene(
  userId: string,
  characterId: string,
  message: string,
  options: ChatSendOptions = {},
): Promise<ChatReply> {
  const res = await request<Record<string, unknown>>("/scenario/chat", {
    method: "POST",
    body: {
      character_id: characterId,
      message,
      user_id: userId,
      ...(options.spicyJustTurnedOff ? { spicy_just_turned_off: true } : {}),
      ...(options.lastMessage ? { last_message: true } : {}),
    },
  });
  return toReply(res);
}

export async function resetChat(userId: string, characterId: string): Promise<void> {
  await request(`/user/${encodeURIComponent(userId)}/character/${encodeURIComponent(characterId)}/reset`, {
    method: "DELETE",
  });
}

export async function resetScene(characterId: string): Promise<void> {
  await request(`/user/scenario/${encodeURIComponent(characterId)}/reset`, { method: "DELETE" });
}

/* -------------------------------------------------------------------------- */
/* Custom characters                                                           */
/* -------------------------------------------------------------------------- */

export async function listCustomCharacters(): Promise<CustomCharacter[]> {
  const res = await request<{ data?: Record<string, unknown>[] }>("/custom-characters");
  return (res.data ?? []).map(normalizeCustom);
}

export async function saveCustomCharacter(
  payload: Record<string, unknown>,
  characterId?: string,
): Promise<CustomCharacter> {
  const res = await request<{ data: Record<string, unknown> }>(
    characterId ? `/custom-characters/${encodeURIComponent(characterId)}` : "/custom-characters",
    { method: characterId ? "PUT" : "POST", body: payload },
  );
  return normalizeCustom(res.data);
}

export async function deleteCustomCharacter(characterId: string): Promise<void> {
  await request(`/custom-characters/${encodeURIComponent(characterId)}`, { method: "DELETE" });
}

export async function describeCustomCharacter(payload: Record<string, unknown>): Promise<string[]> {
  const res = await request<{ data?: { options?: unknown[] } }>("/custom-characters/describe", {
    method: "POST",
    body: payload,
  });
  return toStringArray(res.data?.options);
}

/* -------------------------------------------------------------------------- */
/* Payments (Razorpay)                                                         */
/* -------------------------------------------------------------------------- */

export interface RazorpayOrder {
  key: string;
  orderId: string;
  amount: number;
  currency: string;
}

export async function createRazorpayOrder(body: {
  plan: string;
  kind?: "plan" | "on_demand";
  productId?: string;
  quantity?: number;
}): Promise<RazorpayOrder> {
  const res = await request<{ data: RazorpayOrder }>("/payments/razorpay/order", {
    method: "POST",
    body: {
      plan: body.plan,
      kind: body.kind ?? "plan",
      productId: body.productId ?? body.plan,
      quantity: body.quantity,
    },
  });
  return res.data;
}

export async function verifyRazorpayPayment(body: {
  plan: string;
  orderId: string;
  paymentId: string;
  signature: string;
  kind?: "plan" | "on_demand";
  quantity?: number;
}): Promise<void> {
  await request("/payments/razorpay/verify", { method: "POST", body });
}
