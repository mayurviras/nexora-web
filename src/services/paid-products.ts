import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  FALLBACK_ON_DEMAND,
  FALLBACK_PAID,
  FREE_PLAN,
  parseRemoteOnDemand,
  parseRemotePlans,
  setCatalog,
} from "@/lib/plans";

let loading: Promise<void> | null = null;

export async function ensurePaidProductsLoaded(): Promise<void> {
  if (loading) return loading;
  loading = (async () => {
    try {
      const [plansSnap, onDemandSnap] = await Promise.all([
        getDoc(doc(db(), "paid_products", "paid_plans")),
        getDoc(doc(db(), "paid_products", "on_demand_products")),
      ]);
      const remotePlans = parseRemotePlans(plansSnap.data()?.plans);
      const remoteOnDemand = parseRemoteOnDemand(onDemandSnap.data()?.products);
      setCatalog(
        [FREE_PLAN, ...(remotePlans.length ? remotePlans : FALLBACK_PAID)],
        remoteOnDemand.length ? remoteOnDemand : FALLBACK_ON_DEMAND,
      );
    } catch {
      setCatalog([FREE_PLAN, ...FALLBACK_PAID], FALLBACK_ON_DEMAND);
    }
  })().finally(() => {
    loading = null;
  });
  return loading;
}
