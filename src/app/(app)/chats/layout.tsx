"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ChatWorkspace } from "@/components/layout/chat-workspace";
import { useLayout } from "@/hooks/use-media";

/**
 * Phones: the list and each chat are their own full screens.
 * Larger screens: one workspace that stays mounted while you switch chats.
 */
export default function ChatsLayout({ children }: { children: ReactNode }) {
  const layout = useLayout();
  const pathname = usePathname();
  if (layout === "mobile") {
    const chatOpen = /^\/chats\/[cs]\//.test(pathname);
    return <div className={chatOpen ? "h-full animate-push-in" : "h-full"}>{children}</div>;
  }
  return <ChatWorkspace>{children}</ChatWorkspace>;
}
