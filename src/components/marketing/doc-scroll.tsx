"use client";

import { useEffect } from "react";

/** Public pages scroll the document, unlike the app which scrolls inside its own panes. */
export function DocScroll() {
  useEffect(() => {
    document.body.classList.add("doc-scroll");
    return () => document.body.classList.remove("doc-scroll");
  }, []);
  return null;
}
