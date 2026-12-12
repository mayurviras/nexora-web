export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://ai-chat-node-backend-production.up.railway.app"
).replace(/\/+$/, "");

export const IMAGE_HOST_ENV = (process.env.NEXT_PUBLIC_IMAGE_HOST || "").replace(/\/+$/, "");

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.nexoraai.com";

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "nexora-ai-app",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "nexora-ai-app.firebaseapp.com",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "nexora-ai-app.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "259002302389",
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.appId);

export const SUPPORT = {
  email: "nexora.ai1510@gmail.com",
  phone: "+919328638322",
  phoneLabel: "+91 93286 38322",
  whatsapp: "https://wa.me/919328638322",
};

export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.nexora.app.nexora_app";

export const POLICIES_VERSION = "2026-12-07";
