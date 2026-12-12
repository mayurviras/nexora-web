import { API_URL, IMAGE_HOST_ENV } from "./config";

let host = IMAGE_HOST_ENV || API_URL;
let ready: Promise<void> | null = null;

export function setImageHost(value: string) {
  const clean = (value || "").trim().replace(/\/+$/, "");
  if (clean) host = clean;
}

/** Same lookup the mobile app does: Firestore internal_url/image_url.host. */
export function loadImageHost(loader: () => Promise<string | null>): Promise<void> {
  if (IMAGE_HOST_ENV) return Promise.resolve();
  if (ready) return ready;
  ready = Promise.race([
    loader()
      .then((value) => {
        if (value) setImageHost(value);
      })
      .catch(() => {}),
    new Promise<void>((resolve) => setTimeout(resolve, 2500)),
  ]);
  return ready;
}

export function imageHostReady(): Promise<void> {
  return ready ?? Promise.resolve();
}

export function imageUrl(path?: string | null): string {
  const value = (path || "").trim();
  if (!value) return "";
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  return `${host}/${value.replace(/^\/+/, "")}`;
}
