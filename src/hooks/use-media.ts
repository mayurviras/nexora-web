"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

export function useMediaQuery(query: string, serverDefault = false): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => serverDefault,
  );
}

export type Layout = "mobile" | "tablet" | "desktop";

/** mobile < 768, tablet 768-1279, desktop 1280+ */
export function useLayout(): Layout {
  const tablet = useMediaQuery("(min-width: 768px)");
  const desktop = useMediaQuery("(min-width: 1280px)");
  if (desktop) return "desktop";
  if (tablet) return "tablet";
  return "mobile";
}

export function useIsMobile(): boolean {
  return !useMediaQuery("(min-width: 768px)");
}

export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

/**
 * Keeps a full-screen view exactly on the visible part of the screen.
 * When the keyboard opens, iOS scrolls the page and does not shrink it, which pushes the header away
 * and leaves blank space. This sizes the view to the visual viewport and moves it with it, so the header
 * stays put and only the message list gets shorter. It writes styles directly, so there is no re-render per frame.
 */
export function useVisualViewportFit(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = ref.current;
    const viewport = window.visualViewport;
    if (!enabled || !el || !viewport) return;

    let frame = 0;
    const apply = () => {
      frame = 0;
      const top = Math.round(viewport.offsetTop);
      el.style.height = `${Math.round(viewport.height)}px`;
      el.style.transform = top ? `translate3d(0, ${top}px, 0)` : "";
      // The page itself never needs to scroll; the browser only does it to reveal the focused field.
      if (window.scrollY || document.documentElement.scrollTop) window.scrollTo(0, 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };

    apply();
    viewport.addEventListener("resize", schedule);
    viewport.addEventListener("scroll", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      if (frame) cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", schedule);
      viewport.removeEventListener("scroll", schedule);
      window.removeEventListener("scroll", schedule);
      el.style.height = "";
      el.style.transform = "";
    };
  }, [ref, enabled]);
}

export function useElementSize<T extends HTMLElement>() {
  const [node, setNode] = useState<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const box = entry.contentRect;
      setSize({ width: Math.round(box.width), height: Math.round(box.height) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return [setNode, size] as const;
}
