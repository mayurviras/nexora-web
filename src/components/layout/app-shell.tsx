"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useLayout } from "@/hooks/use-media";
import { isTabRoot } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { BottomNav } from "./bottom-nav";
import { SideNav } from "./side-nav";

/**
 * Phones get one screen at a time with a bottom bar on the four main tabs.
 * Tablets get a slim rail, desktops a full sidebar.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const layout = useLayout();
  const pathname = usePathname();
  const mobile = layout === "mobile";
  return (
    <div className={cn("flex h-dvh w-full overflow-hidden bg-bg", mobile && "flex-col")}>
      {!mobile ? <SideNav wide={layout === "desktop"} /> : null}
      <main className="relative min-h-0 min-w-0 flex-1">{children}</main>
      {mobile && isTabRoot(pathname) ? <BottomNav /> : null}
    </div>
  );
}
