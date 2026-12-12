const KEY = "nexora.device.id";

function randomId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Stable per-browser id used for the free message allowance. */
export function deviceId(): string {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored) return stored;
    const created = `web-${randomId()}`;
    localStorage.setItem(KEY, created);
    return created;
  } catch {
    return `web-${randomId()}`;
  }
}
