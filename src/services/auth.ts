import {
  GoogleAuthProvider,
  deleteUser,
  getRedirectResult,
  reauthenticateWithPopup,
  signInAnonymously,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, firebaseAuth, storage } from "@/lib/firebase";
import { POLICIES_VERSION } from "@/lib/config";
import { useAuth } from "@/stores/auth";
import { startUserSync, stopUserSync } from "@/stores/user-sync";
import { countryCode } from "./region";

export type SignInOutcome = "ok" | "canceled" | "redirect";

async function ensureUserDoc(user: User, name: string, email: string) {
  const ref_ = doc(db(), "users", user.uid);
  const existing = await getDoc(ref_).catch(() => null);
  const data: Record<string, unknown> = {};
  if (!existing?.exists()) data.timestamp = serverTimestamp();
  if (name.trim()) data.name = name.trim();
  if (email.trim()) data.email = email.trim();
  if (!existing?.exists() || !existing.data()?.country) {
    const country = await countryCode().catch(() => "");
    if (country) data.country = country;
  }
  if (Object.keys(data).length) await setDoc(ref_, data, { merge: true });
}

export async function signInWithGoogle(): Promise<SignInOutcome> {
  const auth = firebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    const result = await signInWithPopup(auth, provider);
    await ensureUserDoc(result.user, result.user.displayName ?? "", result.user.email ?? "");
    return "ok";
  } catch (error) {
    const code = (error as { code?: string }).code ?? "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return "canceled";
    if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      await signInWithRedirect(auth, provider);
      return "redirect";
    }
    throw error;
  }
}

/** Finishes a redirect sign-in. Call once when the app starts. */
export async function finishRedirectSignIn() {
  try {
    const result = await getRedirectResult(firebaseAuth());
    if (result?.user) await ensureUserDoc(result.user, result.user.displayName ?? "", result.user.email ?? "");
  } catch {}
}

export async function signInAsGuest(): Promise<void> {
  const result = await signInAnonymously(firebaseAuth());
  await ensureUserDoc(result.user, "", "");
}

export async function signOut() {
  await fbSignOut(firebaseAuth());
}

export async function completeAccountSetup(input: { name: string; dateOfBirth: Date }) {
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error("Sign in before saving your profile.");
  const name = input.name.trim();
  await updateProfile(user, { displayName: name }).catch(() => {});
  await setDoc(
    doc(db(), "users", user.uid),
    {
      name,
      dateOfBirth: input.dateOfBirth.toISOString(),
      ageVerified: true,
      isProfileComplete: true,
      acceptedUserGuidelines: true,
      acceptedPrivacyPolicy: true,
      policiesAcceptedAt: serverTimestamp(),
      policiesVersion: POLICIES_VERSION,
      lastUpdated: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function saveLanguage(code: string, name: string) {
  try {
    localStorage.setItem("nexora.language", code);
  } catch {}
  const user = firebaseAuth().currentUser;
  if (!user) return;
  await setDoc(
    doc(db(), "users", user.uid),
    { preferred_language: code, preferred_language_name: name, language_updated_at: serverTimestamp() },
    { merge: true },
  );
}

export async function updateProfileDetails(input: { name: string; photo?: File | null }) {
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error("Sign in again to update your profile.");
  const patch: Record<string, unknown> = { name: input.name.trim(), lastUpdated: serverTimestamp() };
  let photoURL: string | undefined;
  if (input.photo) {
    const file = ref(storage(), `profile_photos/${user.uid}.jpg`);
    await uploadBytes(file, input.photo, { contentType: input.photo.type || "image/jpeg" });
    photoURL = await getDownloadURL(file);
    patch.profilePhotoUrl = photoURL;
  }
  await updateProfile(user, { displayName: input.name.trim(), ...(photoURL ? { photoURL } : {}) }).catch(() => {});
  await updateDoc(doc(db(), "users", user.uid), patch);
}

export async function uploadCustomCharacterPhoto(file: File): Promise<string> {
  const user = firebaseAuth().currentUser;
  if (!user) throw new Error("Sign in again, then save this character.");
  const target = ref(storage(), `custom_characters/${user.uid}/${Date.now()}.jpg`);
  await uploadBytes(target, file, { contentType: file.type || "image/jpeg" });
  return getDownloadURL(target);
}

export async function deleteAccount() {
  const user = firebaseAuth().currentUser;
  if (!user) return;
  // Stop listening first, so removing the profile does not bounce the screen to onboarding.
  stopUserSync();
  useAuth.getState().setStatus("loading");
  try {
    await deleteDoc(doc(db(), "users", user.uid));
    try {
      await deleteUser(user);
    } catch (error) {
      if ((error as { code?: string }).code === "auth/requires-recent-login" && !user.isAnonymous) {
        await reauthenticateWithPopup(user, new GoogleAuthProvider());
        await deleteUser(user);
      } else {
        throw error;
      }
    }
  } catch (error) {
    startUserSync(user.uid);
    throw error;
  }
}
