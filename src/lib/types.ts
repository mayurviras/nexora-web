export type ChatKind = "c" | "s";

export interface Profile {
  character_id: string;
  name: string;
  age: number;
  location: string;
  profession: string;
  description: string;
  category: string;
  tags: string[];
  profile_image: string;
  other_images: string[];
  moods: string[];
  /** Set for characters the user created. */
  custom?: boolean;
}

export interface Scene {
  character_id: string;
  name: string;
  age: number;
  location: string;
  relationship: string;
  heat: string;
  tags: string[];
  profile_image: string;
  scenario: string;
  opening_message: string;
  opening_message_hi: string;
  audience: string;
  speech: string;
  gender?: string;
  custom?: boolean;
}

export interface CustomCharacter {
  character_id: string;
  name: string;
  age: number;
  relation: string;
  char_type: "roleplay" | "scenario";
  description: string;
  mood: string;
  personality: string;
  gender: string;
  flirt_level: number;
  profile_image: string;
  opening_message: string;
}

export interface ChatListItem {
  characterId: string;
  name: string;
  image: string;
  lastMessage: string;
  description: string;
  time: number;
  unread: boolean;
  spicy: boolean;
  isScene: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Unix seconds. */
  timestamp: number;
  imageUrl?: string;
  gifUrl?: string;
  status?: "sending" | "failed";
}

export type PlanId = "free" | "trial" | "startup" | "standard" | "unlimited";

export interface Subscription {
  plan: PlanId;
  startedAt: number | null;
  expiresAt: number | null;
  spicyIds: string[];
  usageDay: string;
  totalCount: number;
  spicyCount: number;
  /** Legacy aliases mirrored from spicy usage. */
  adultDay: string;
  adultCount: number;
  onDemandTotalRemaining: number;
  onDemandSpicyRemaining: number;
}

export interface UserProfileDoc {
  name?: string;
  email?: string;
  dateOfBirth?: string;
  isProfileComplete?: boolean;
  ageVerified?: boolean;
  preferred_language?: string;
  preferred_language_name?: string;
  country?: string;
  profilePhotoUrl?: string;
}

export interface BlockedCharacter {
  characterId: string;
  name: string;
  imageUrl: string;
  blockedAt: number;
}

/** A catalog entry that can open a chat, from the list or from a scene. */
export interface ChatTarget {
  id: string;
  kind: ChatKind;
  name: string;
  image: string;
  age: number;
  location: string;
  subtitle: string;
  description: string;
  tags: string[];
  opening?: string;
  category?: string;
}
