import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";
import { firebaseConfig } from "./config";

let app: FirebaseApp | null = null;
let firestore: Firestore | null = null;

export function firebaseApp(): FirebaseApp {
  if (app) return app;
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return app;
}

export function firebaseAuth(): Auth {
  return getAuth(firebaseApp());
}

export function db(): Firestore {
  if (firestore) return firestore;
  const instance = firebaseApp();
  try {
    // Local cache makes returning visits feel instant (chat list, plan, blocked).
    firestore = initializeFirestore(instance, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    firestore = getFirestore(instance);
  }
  return firestore;
}

export function storage(): FirebaseStorage {
  return getStorage(firebaseApp());
}
