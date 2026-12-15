import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db, firebaseAuth } from "@/lib/firebase";
import { dayKey } from "@/lib/utils";
import { activePlanId, usePlan } from "@/stores/plan";
import { webUsageId } from "./device";
import { countryCode, regionKey } from "./region";

export type QuotaBlock = "none" | "today" | "spicy" | "period" | "unavailable";

export interface QuotaResult {
  allowed: boolean;
  spicy: boolean;
  block: QuotaBlock;
  todayLimit: number;
  todayTotal: number;
  used: number;
  tomorrowLimit: number | null;
  /** Messages left today in the overall allowance. null for paid plans. */
  remaining: number | null;
}

const PAID: QuotaResult = {
  allowed: true,
  spicy: false,
  block: "none",
  todayLimit: 0,
  todayTotal: 0,
  used: 0,
  tomorrowLimit: null,
  remaining: null,
};

const FALLBACK: Record<string, number[]> = {
  india_total: [30, 20, 10],
  india_spicy: [15, 10, 5],
  tier1_total: [50, 30, 30, 30, 20, 20],
  tier1_spicy: [25, 25, 15, 15],
  other_total: [40, 30, 20, 10],
  other_spicy: [20, 15, 10],
};

let limits = { ...FALLBACK };
let loading: Promise<void> | null = null;
let queue: Promise<unknown> = Promise.resolve();

function ints(group: unknown, field: string, fallback: number[]): number[] {
  if (!group || typeof group !== "object") return fallback;
  const raw = (group as Record<string, unknown>)[field];
  if (!Array.isArray(raw) || !raw.length) return fallback;
  return raw.map((item) => (typeof item === "number" ? Math.trunc(item) : parseInt(String(item), 10) || 0));
}

function loadSettings(): Promise<void> {
  loading ??= (async () => {
    try {
      const snap = await getDoc(doc(db(), "global_settings", "message_limit_setting"));
      const data = snap.data();
      if (!data) return;
      limits = {
        india_total: ints(data.india, "total_messages", FALLBACK.india_total),
        india_spicy: ints(data.india, "spicy_message", FALLBACK.india_spicy),
        tier1_total: ints(data.tier_1_countries, "total_messages", FALLBACK.tier1_total),
        tier1_spicy: ints(data.tier_1_countries, "spicy_message", FALLBACK.tier1_spicy),
        other_total: ints(data.other_countries, "total_messages", FALLBACK.other_total),
        other_spicy: ints(data.other_countries, "spicy_message", FALLBACK.other_spicy),
      };
    } catch {}
  })();
  return loading;
}

function parseDay(value: string | undefined): Date | null {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000);
}

function count(data: Record<string, unknown>, field: string): number {
  const v = data[field];
  return typeof v === "number" ? Math.trunc(v) : parseInt(String(v ?? "0"), 10) || 0;
}

function todayCounts(data: Record<string, unknown>, today: string): [number, number] {
  if (String(data.usageDay ?? "") === today && data.totalCount != null) {
    return [count(data, "totalCount"), count(data, "spicyCount")];
  }
  return [0, 0];
}

function unavailable(spicy: boolean): QuotaResult {
  return { ...PAID, allowed: false, spicy, block: "unavailable", remaining: 0 };
}

async function evaluate(spicy: boolean, consume: boolean): Promise<QuotaResult> {
  try {
    if (activePlanId(usePlan.getState().sub) !== "free") return PAID;
    const [, country, device] = await Promise.all([loadSettings(), countryCode(), webUsageId()]);
    if (!device) return unavailable(spicy);
    const region = regionKey(country);
    const totalSchedule = limits[`${region}_total`] ?? [];
    const spicySchedule = limits[`${region}_spicy`] ?? [];
    const today = dayKey();
    const uid = firebaseAuth().currentUser?.uid ?? "";
    const ref = doc(db(), "device_message_usage", device);

    return await runTransaction(db(), async (tx) => {
      const snap = await tx.get(ref);
      const data = (snap.data() ?? {}) as Record<string, unknown>;
      const started = parseDay(String(data.startedOn ?? "")) ?? parseDay(today)!;
      const dayIndex = daysBetween(started, parseDay(today)!);
      const known = Array.isArray(data.userIds) ? (data.userIds as unknown[]).map(String).filter(Boolean) : [];
      const userIds = uid && !known.includes(uid) ? [...known, uid] : known;
      const linked = !uid || known.includes(uid);
      const hasTomorrow = dayIndex + 1 < totalSchedule.length;
      const tomorrowTotal = hasTomorrow ? totalSchedule[dayIndex + 1] : null;
      const tomorrowSpicy = hasTomorrow ? (spicySchedule[dayIndex + 1] ?? 0) : null;

      const touch = (extra: Record<string, unknown>) =>
        tx.set(
          ref,
          {
            deviceId: device,
            region,
            startedOn: dayKey(started),
            userIds,
            lastUserId: uid,
            platform: "web",
            updatedAt: serverTimestamp(),
            ...extra,
          },
          { merge: true },
        );

      if (dayIndex < 0 || dayIndex >= totalSchedule.length) {
        if (consume || !snap.exists() || !linked) touch({});
        return { allowed: false, spicy, block: "period", todayLimit: 0, todayTotal: 0, used: 0, tomorrowLimit: null, remaining: 0 } as QuotaResult;
      }

      const [totalUsed, spicyUsed] = todayCounts(data, today);
      const totalLimit = totalSchedule[dayIndex];
      const spicyLimit = spicySchedule[dayIndex] ?? 0;
      const regularOpen = totalUsed < totalLimit;

      const blocked = (block: QuotaBlock, limit: number, tomorrow: number | null): QuotaResult => {
        if (consume || !snap.exists() || !linked) touch({});
        return {
          allowed: false,
          spicy,
          block,
          todayLimit: limit,
          todayTotal: totalLimit,
          used: block === "spicy" ? spicyUsed : totalUsed,
          tomorrowLimit: tomorrow,
          remaining: Math.max(0, totalLimit - totalUsed),
        };
      };

      if (!regularOpen) return blocked("today", totalLimit, tomorrowTotal);
      if (spicy && spicyUsed >= spicyLimit) return blocked("spicy", spicyLimit, tomorrowSpicy);

      const base = {
        allowed: true,
        spicy,
        block: "none" as QuotaBlock,
        todayLimit: spicy ? spicyLimit : totalLimit,
        todayTotal: totalLimit,
        tomorrowLimit: spicy ? tomorrowSpicy : tomorrowTotal,
      };
      if (!consume) {
        return { ...base, used: spicy ? spicyUsed : totalUsed, remaining: totalLimit - totalUsed };
      }
      touch({ usageDay: today, totalCount: totalUsed + 1, spicyCount: spicy ? spicyUsed + 1 : spicyUsed });
      return {
        ...base,
        used: spicy ? spicyUsed + 1 : totalUsed + 1,
        remaining: totalLimit - totalUsed - 1,
      };
    });
  } catch {
    return unavailable(spicy);
  }
}

function serialized<T>(action: () => Promise<T>): Promise<T> {
  const run = queue.then(action);
  queue = run.catch(() => {});
  return run;
}

/** Creates / links this browser IP to device_message_usage so free limits apply immediately. */
export async function ensureWebDeviceUsage(): Promise<void> {
  await loadSettings();
  const [country, device] = await Promise.all([countryCode(), webUsageId()]);
  if (!device) return;
  const uid = firebaseAuth().currentUser?.uid ?? "";
  const ref = doc(db(), "device_message_usage", device);
  await runTransaction(db(), async (tx) => {
    const snap = await tx.get(ref);
    const data = (snap.data() ?? {}) as Record<string, unknown>;
    const known = Array.isArray(data.userIds) ? (data.userIds as unknown[]).map(String).filter(Boolean) : [];
    const userIds = uid && !known.includes(uid) ? [...known, uid] : known;
    const started = String(data.startedOn ?? "") || dayKey();
    tx.set(
      ref,
      {
        deviceId: device,
        region: regionKey(country),
        startedOn: started,
        userIds,
        lastUserId: uid,
        platform: "web",
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  });
}

/** Reads today's allowance without using a message. */
export function peekFreeQuota(spicy = false) {
  return serialized(() => evaluate(spicy, false));
}

/** Uses one free message if the device still has some left. */
export function consumeFreeQuota(spicy = false) {
  return serialized(() => evaluate(spicy, true));
}
