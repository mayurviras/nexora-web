"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const positions = new Map<string, number>();

/**
 * Keeps the scroll position of a screen, so Back returns to the same spot in
 * the list, the way a native app does.
 */
export function useScrollMemory<T extends HTMLElement>(ready = true, extraKey = "") {
  const ref = useRef<T>(null);
  const pathname = usePathname();
  const key = `${pathname}${extraKey}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || !ready) return;
    const saved = positions.get(key);
    if (saved) el.scrollTop = saved;
    const onScroll = () => positions.set(key, el.scrollTop);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [key, ready]);

  return ref;
}
