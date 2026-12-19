import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";

export type Platform = "android" | "ios" | "windows" | "mac" | "linux" | "other";

const COLLECTION = "track_marketing";

export function detectPlatform(userAgent: string): Platform {
  // Android also says "Linux", and iOS also says "Mac OS X", so those two go first.
  if (/android/i.test(userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "ios";
  if (/windows/i.test(userAgent)) return "windows";
  if (/macintosh|mac os x/i.test(userAgent)) return "mac";
  if (/linux|cros/i.test(userAgent)) return "linux";
  return "other";
}

/** The id becomes a Firestore document id, so only plain campaign ids are accepted ("__" is reserved). */
export function isCampaignId(id: string | null): id is string {
  return id !== null && /^(?!__)[A-Za-z0-9_-]{1,64}$/.test(id);
}

/**
 * track_marketing/{id}           totals, plus the details of the latest click
 * track_marketing/{id}/clicks/*  one record per click
 */
export async function trackMarketingClick(id: string, platform: Platform, ipaddress: string) {
  try {
    const db = adminDb();
    if (!db) {
      console.error("Marketing click not tracked: FIREBASE_SERVICE is not set");
      return;
    }
    const campaign = db.collection(COLLECTION).doc(id);
    const details = { timestamp: FieldValue.serverTimestamp(), ipaddress, platform };
    const batch = db.batch();
    batch.set(
      campaign,
      {
        ...details,
        click: FieldValue.increment(1),
        platform_clicks: { [platform]: FieldValue.increment(1) },
      },
      { merge: true },
    );
    batch.create(campaign.collection("clicks").doc(), details);
    await batch.commit();
  } catch (error) {
    console.error("Marketing click not tracked:", error);
  }
}
