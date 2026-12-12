/** Country used for the free-message schedule and to pick the right allowance. */
const KEY = "nexora.country";

export const TIER1_COUNTRIES = new Set([
  "US", "CA", "MX", "AE", "SA", "AU", "SG", "NZ",
  "AD", "AL", "AT", "AX", "BA", "BE", "BG", "BY", "CH", "CY", "CZ", "DE", "DK",
  "EE", "ES", "FI", "FO", "FR", "GB", "GG", "GI", "GR", "HR", "HU", "IE", "IM",
  "IS", "IT", "JE", "LI", "LT", "LU", "LV", "MC", "MD", "ME", "MK", "MT", "NL",
  "NO", "PL", "PT", "RO", "RS", "RU", "SE", "SI", "SK", "SM", "UA", "VA", "XK",
]);

export type RegionKey = "india" | "tier1" | "other";

export function regionKey(code: string | null | undefined): RegionKey {
  const value = (code || "").trim().toUpperCase();
  if (value === "IN") return "india";
  if (TIER1_COUNTRIES.has(value)) return "tier1";
  return "other";
}

let pending: Promise<string> | null = null;

async function lookup(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const data = (await response.json()) as Record<string, unknown>;
    if (data.success === false) return null;
    const code = String(data.country_code ?? data.countryCode ?? "").trim().toUpperCase();
    return code.length === 2 ? code : null;
  } catch {
    return null;
  }
}

export function countryCode(): Promise<string> {
  pending ??= (async () => {
    const found = await Promise.any(
      ["https://ipwho.is/", "https://ipapi.co/json/"].map(async (url) => {
        const code = await lookup(url);
        if (!code) throw new Error("none");
        return code;
      }),
    ).catch(() => null);
    if (found) {
      try {
        localStorage.setItem(KEY, found);
      } catch {}
      return found;
    }
    try {
      const cached = localStorage.getItem(KEY);
      if (cached) return cached;
    } catch {}
    // Indian standard time is the strongest offline hint we have.
    try {
      if (Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Calcutta" ||
          Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Kolkata") return "IN";
    } catch {}
    return "";
  })();
  return pending;
}
