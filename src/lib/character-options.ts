/** Mirrors custom_character_agent.py so the form only offers values the service accepts. */
export const RELATIONS = [
  "Girlfriend", "Wife", "Husband", "Boyfriend", "Crush", "Best friend", "Coworker", "Neighbor",
  "Stranger", "Ex", "Roommate", "Boss", "Wife's friend", "Friend's wife", "Friend's sis", "Wife's sis",
  "Step sis", "Step mom", "Step brother", "Bhabhi", "Sister-in-law", "Mother-in-law", "Neighbor's wife",
  "Boss's wife", "Colleague", "Fling", "Affair", "Maid", "Landlord", "Gym trainer", "Doctor", "Senior",
];

export const MOODS = [
  "Warm", "Playful", "Flirty", "Shy", "Confident", "Moody", "Caring", "Teasing",
  "Serious", "Soft", "Naughty", "Romantic", "Jealous", "Lonely", "Seductive", "Cold",
];

export const PERSONALITIES = [
  "Sweet", "Sarcastic", "Calm", "Bold", "Gentle", "Mysterious", "Cheerful", "Reserved", "Caring", "Playful",
];

export const GENDERS = ["Female", "Male", "Trans"];

export const FLIRT_LEVELS = [
  { level: 1, title: "Totally guarded", hint: "Distant and hard to impress." },
  { level: 2, title: "Innocent & reserved", hint: "Friendly talk with very little flirting." },
  { level: 3, title: "Warm & teasing", hint: "Warm first, then light teasing." },
  { level: 4, title: "Romantic & flirting", hint: "Openly flirty with real tension." },
  { level: 5, title: "Bold & dirty", hint: "Answers in kind when you turn it up." },
  { level: 6, title: "Explicit & full of lust", hint: "No limits. Fully uncensored." },
];

export const REPORT_MESSAGE_OPTIONS = [
  "Offensive content", "Hate/harassment", "Spam / inappropriate", "Violence", "Harmful/unsafe",
  "Illogical", "Boring", "Not true", "Repetitive", "Out of profile", "Bad memory",
  "Too long", "Too short", "Error message",
];

export const REPORT_CHARACTER_OPTIONS = [
  "Looks like a minor", "Offensive content", "Hate/harassment", "Spam / inappropriate",
  "Harmful/unsafe", "Wrong profile details", "Broken or missing photos", "Other",
];
