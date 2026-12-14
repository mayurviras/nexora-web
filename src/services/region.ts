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

const IP_KEY = "nexora.client.ip";

export interface ClientNetwork {
  country: string;
  ip: string;
}

let pending: Promise<ClientNetwork> | null = null;

function cleanIp(raw: unknown): string {
  const value = String(raw ?? "").trim();
  if (!value || value.length > 64) return "";
  return /^[0-9a-fA-F:.]+$/.test(value) ? value : "";
}

async function lookup(url: string): Promise<ClientNetwork | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    const data = (await response.json()) as Record<string, unknown>;
    if (data.success === false) return null;
    const code = String(data.country_code ?? data.countryCode ?? "").trim().toUpperCase();
    const ip = cleanIp(data.ip);
    if (code.length !== 2 && !ip) return null;
    return { country: code.length === 2 ? code : "", ip };
  } catch {
    return null;
  }
}

function readCached(key: string): string {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function writeCached(key: string, value: string) {
  if (!value) return;
  try {
    localStorage.setItem(key, value);
  } catch {}
}

/** Country and public IP from one lookup. The IP is the web quota key. */
export function clientNetwork(): Promise<ClientNetwork> {
  pending ??= (async () => {
    const found = await Promise.any(
      ["https://ipwho.is/", "https://ipapi.co/json/"].map(async (url) => {
        const network = await lookup(url);
        if (!network?.ip) throw new Error("none");
        return network;
      }),
    ).catch(() => null);
    const country = found?.country || readCached(KEY);
    const ip = found?.ip || readCached(IP_KEY);
    if (found?.country) writeCached(KEY, found.country);
    if (found?.ip) writeCached(IP_KEY, found.ip);
    if (country || ip) return { country, ip };
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (zone === "Asia/Calcutta" || zone === "Asia/Kolkata") return { country: "IN", ip: "" };
    } catch {}
    return { country: "", ip: "" };
  })();
  return pending;
}

export function countryCode(): Promise<string> {
  return clientNetwork().then((network) => network.country);
}

export function clientIp(): Promise<string> {
  return clientNetwork().then((network) => network.ip);
}
