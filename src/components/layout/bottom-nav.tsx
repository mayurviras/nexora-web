"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { useChats } from "@/stores/chats";

export function BottomNav() {
  const pathname = usePathname();
  const unread = useChats((s) => s.items.filter((i) => i.unread).length);
  return (
    <nav
      aria-label="Main"
      className="relative z-20 shrink-0 border-t border-line bg-bg/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      <ul className="mx-auto flex h-[60px] max-w-md items-stretch px-2">
        {NAV.filter((item) => item.mobile).map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="relative flex h-full flex-col items-center justify-center gap-1 active:scale-90 transition-transform"
              >
                {active ? (
                  <motion.span
                    layoutId="bottom-nav-dot"
                    className="absolute top-0 h-[3px] w-8 rounded-full bg-accent"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                ) : null}
                <span className="relative">
                  <Icon
                    className={cn(
                      "size-[22px] transition-colors",
                      active ? "text-accent" : item.highlight ? "text-accent/85" : "text-ink-3",
                    )}
                    strokeWidth={active || item.highlight ? 2.4 : 2}
                  />
                  {item.badge === "unread" && unread > 0 ? (
                    <span className="absolute -top-1.5 -right-2 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-4 text-white">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  ) : null}
                </span>
                <span className={cn("text-[11px] font-semibold", active || item.highlight ? (active ? "text-ink" : "text-ink-2") : "text-ink-3")}>
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
