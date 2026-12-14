import { clientIp } from "./region";

/** Firestore id for this visitor. A new account on the same IP keeps the same allowance. */
export async function webUsageId(): Promise<string | null> {
  const ip = (await clientIp()).trim();
  if (!ip) return null;
  return `web_${ip}`;
}
