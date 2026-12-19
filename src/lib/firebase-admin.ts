// Server only. Never import this from a client component.
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { firebaseConfig } from "./config";

let firestore: Firestore | null = null;

/** Admin Firestore, or null when FIREBASE_SERVICE (the service account JSON, same as the Node API) is not set. */
export function adminDb(): Firestore | null {
  if (firestore) return firestore;
  const serviceAccount = process.env.FIREBASE_SERVICE;
  if (!serviceAccount && !process.env.FIRESTORE_EMULATOR_HOST) return null;
  const app =
    getApps()[0] ??
    initializeApp(
      serviceAccount
        ? { credential: cert(JSON.parse(serviceAccount)) }
        : { projectId: firebaseConfig.projectId },
    );
  firestore = getFirestore(app);
  return firestore;
}
