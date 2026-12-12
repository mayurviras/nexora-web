"use client";

import { useState, type ReactNode } from "react";
import { OverlayRootProvider } from "@/components/ui/sheet";

export const FRAME_WIDTH = 390;

/**
 * A phone-shaped window for the chat on tablets and desktops. Sheets opened
 * inside it stay inside it, so nothing spills over the rest of the page.
 */
export function PhoneFrame({ height, children }: { height: number; children: ReactNode }) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  return (
    <div
      className="relative shrink-0 rounded-[48px] bg-[#0a0c12] p-[9px] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/12"
      style={{ width: FRAME_WIDTH + 18, height }}
    >
      <div className="relative size-full overflow-hidden rounded-[40px] bg-bg isolate">
        <OverlayRootProvider value={{ el: root, framed: true }}>{children}</OverlayRootProvider>
        <div ref={setRoot} className="pointer-events-none absolute inset-0 z-[80]" />
      </div>
    </div>
  );
}
