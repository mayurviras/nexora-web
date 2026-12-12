/**
 * Decides whether a chat message is sexual or explicit. Same rules as the mobile app's
 * AdultContentDetector, so web and app agree on when Spicy Chat is needed.
 * Short Latin words match as whole words so ordinary text is not flagged.
 */

const SUFFIXES = new Set(["s", "es", "ed", "ing", "er", "ers", "y"]);

const ACCENTS: Record<string, string> = {"á": "a", "à": "a", "â": "a", "ä": "a", "ã": "a", "é": "e", "è": "e", "ê": "e", "ë": "e", "í": "i", "ì": "i", "î": "i", "ï": "i", "ó": "o", "ò": "o", "ô": "o", "ö": "o", "õ": "o", "ú": "u", "ù": "u", "û": "u", "ü": "u", "ñ": "n", "ç": "c"};

const STEMS = ["fuck", "fck", "fuk", "sex", "porn", "nude", "boob", "penis", "vagin", "horny", "orgasm", "erotic", "slut", "whore", "lund", "lauda", "chud", "choot", "chut", "gaand", "randi", "bhosd", "chuchi", "nangi"];

const PHRASES = ["blow job", "blowjob", "hand jha cob", "handjob", "deep throat", "deepthroat", "doggy style", "doggystyle", "jerk off", "jack off", "make me cum", "eat me out", "go down on", "bend over", "spread your", "take off your clothes", "send nudes", "sex chat", "role play sex"];

const WORDS = new Set(["sex", "sexy", "sexual", "sexe", "nude", "nudes", "naked", "boob", "boobs", "boobie", "boobies", "tit", "tits", "titties", "nipple", "nipples", "breast", "breasts", "ass", "asses", "asshole", "butt", "buttock", "buttocks", "cock", "cocks", "dick", "dicks", "penis", "pussy", "vagina", "vulva", "clit", "clitoris", "anal", "anus", "cum", "cumming", "semen", "sperm", "orgasm", "horny", "horni", "slut", "slutty", "whore", "porn", "porno", "xxx", "nsfw", "fetish", "bdsm", "bondage", "dildo", "vibrator", "masturbate", "masturbation", "handjob", "blowjob", "rimjob", "threesome", "foursome", "incest", "milf", "dilf", "creampie", "squirt", "squirting", "suck", "sucks", "sucking", "nudepic", "sext", "sexting", "erotic", "erotica", "kink", "kinky", "orgy", "boner", "erection", "hentai", "rule34", "onlyfans", "camgirl", "stripper", "striptease", "thong", "lingerie", "panties", "nanga", "nangi", "nange", "chuchi", "chuchiyan", "choot", "chut", "chutiy", "chutiya", "chutiye", "lund", "loda", "lauda", "lavda", "lavde", "gand", "gaand", "gandoo", "bhosda", "bhosdi", "bhosdike", "bsdk", "randi", "raand", "chudai", "chudwa", "chod", "chodo", "chodna", "chodoge", "jhant", "muth", "muthi", "haramkhor", "sexyy", "cono", "polla", "verga", "pene", "follar", "follame", "follando", "tetas", "teta", "culo", "culazo", "mamada", "mamon", "puta", "puto", "prostituta", "mojada", "desnuda", "desnudo", "nalgas", "trasero", "chupar", "baise", "baiser", "baisons", "nichon", "nichons", "chatte", "couille", "couilles", "salope", "encule", "enculer", "sucer", "nue", "seins", "fesse", "fesses", "orgasme", "branler", "branlette", "levrette", "ficken", "fick", "ficke", "fotze", "schwanz", "muschi", "titten", "titte", "arsch", "arschloch", "bumsen", "blasen", "wichsen", "sperma", "nackt", "geil", "nutte", "hure", "orgasmus", "pornografie", "buceta", "caralho", "foder", "fodas", "foda", "piroca", "pica", "peito", "peitos", "bunda", "gozar", "porra", "punheta", "boquete", "transa", "tesao", "pelada", "pelado", "xoxota", "rola", "pau", "cazzo", "figa", "scopare", "scopami", "tette", "minchia", "fica", "sborra", "pompino", "puttana", "troia", "nuda", "nudo", "seno", "seni", "orgasmo", "neuken", "lul", "kut", "tieten", "tiet", "kont", "pijpen", "aftrekken", "naakt", "hoer", "kurwa", "chuj", "cipa", "cipka", "pierdolic", "jebac", "dupa", "cycki", "cycek", "naga", "nagi", "orgazm", "amcik", "yarrak", "siktir", "sikeyim", "gotveren", "sakso", "bosalmak", "ciplak", "orospu", "hui", "huy", "pizda", "ebat", "siski", "minet", "traht", "yebat", "ngentot", "memek", "kontol", "pepek", "bokong", "telanjang", "buoi", "khoa than"]);

const SCRIPT_TERMS = ["चूत", "चुत", "लूंड", "लंड", "लन्ड", "गांड", "गाण्ड", "चुदाई", "चोद", "चूची", "चुची", "नंगी", "नंगा", "रंडी", "रांड", "भोसडी", "भोसड़ा", "स्तन", "योनि", "संभोग", "göt", "ચૂત", "લંડ", "ગાંડ", "ચૂચી", "ચોદ", "નાંગી", "રાંડ", "চুত", "লন্ড", "গাণ্ড", "চুদা", "চুচি", "নগ্ন", "ஊம்பு", "சூத்து", "ஆபாச", "நிர்வாண", "సంభోగం", "నగ్నంగా", "మూల", "దెంగు", "ನಗ್ನ", "ಲೈಂಗಿಕ", "നഗ്ന", "ലൈംഗിക", "ਚੂਤ", "ਲੰਡ", "ਗਾਂਡ", "ਨੰਗੀ", "چوت", "لنڈ", "گانڈ", "چوچی", "ننگی", "چود", "كس", "طيز", "زب", "نيك", "مؤخر", "بزاز", "حلمة", "عارية", "لحس", "شرموطة", "قحبة", "хуй", "пизд", "ебат", "ебл", "сиськ", "минет", "трах", "голая", "голый", "порно", "оргазм", "сперма", "セックス", "エロ", "おっぱい", "まんこ", "ちんこ", "ちんぽ", "中出し", "フェラ", "アナル", "섹스", "야동", "자지", "보지", "가슴", "나체", "딸딸", "애무", "做爱", "性爱", "操逼", "鸡巴", "阴道", "乳房", "裸照", "色情", "口交", "肛交", "เย็ด", "หี", "ควย", "นม", "เปลือย", "địt", "lồn", "buồi", "vú", "khỏa thân"];

function foldLatin(value: string): string {
  let out = "";
  for (const char of value) out += ACCENTS[char] ?? char;
  return out;
}

function matchesStem(token: string, stem: string): boolean {
  if (!token.startsWith(stem)) return false;
  const rest = token.slice(stem.length);
  return rest === "" || SUFFIXES.has(rest);
}

export function isAdultText(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  if (SCRIPT_TERMS.some((term) => lower.includes(term))) return true;

  const normalized = foldLatin(lower)
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return false;
  if (PHRASES.some((phrase) => normalized.includes(phrase))) return true;

  for (const token of normalized.split(" ")) {
    if (!token) continue;
    if (WORDS.has(token)) return true;
    if (STEMS.some((stem) => matchesStem(token, stem))) return true;
  }
  return false;
}
