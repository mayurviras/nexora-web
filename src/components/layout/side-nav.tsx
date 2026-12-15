"use client";

import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/ui/char-image";
import { Wordmark, LogoMark } from "@/components/ui/logo";
import { daysLeft } from "@/lib/utils";
import { isActive, NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { useAuth } from "@/stores/auth";
import { useChats } from "@/stores/chats";
import { activePlanId, usePlan } from "@/stores/plan";
import { planInfo } from "@/lib/plans";

/** `wide` shows labels beside icons (desktop); otherwise a slim icon rail (tablet). */
export function SideNav({ wide }: { wide: boolean }) {
  const pathname = usePathname();
  const unread = useChats((s) => s.items.filter((i) => i.unread).length);
  const user = useAuth((s) => s.user);
  const profile = useAuth((s) => s.profile);
  const sub = usePlan((s) => s.sub);
  const planId = activePlanId(sub);
  const name = profile.name || user?.displayName || "Guest";
  const items = NAV.filter((item) => item.href !== "/me");

  return (
    <aside
      className={cn(
        "relative z-20 flex shrink-0 flex-col border-r border-line bg-bg-deep py-5",
        wide ? "w-[256px] px-4" : "w-[88px] items-center px-2",
      )}
    >
      <Link href="/discover" className={cn("mb-7 flex items-center", wide ? "px-2" : "justify-center")} aria-label="Nexora home">
        {wide ? <Wordmark /> : <LogoMark className="size-10" />}
      </Link>

      <nav aria-label="Main" className="flex flex-1 flex-col gap-1.5">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          const highlight = item.highlight === true;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center rounded-2xl transition-colors",
                wide ? "h-12 gap-3.5 px-3.5" : "h-[62px] w-[68px] flex-col justify-center gap-1",
                highlight && !active
                  ? wide
                    ? "border border-accent/35 bg-accent/12 text-ink hover:border-accent/55 hover:bg-accent/18"
                    : "border border-accent/35 bg-accent/12 text-ink"
                  : active
                    ? "text-ink"
                    : "text-ink-2 hover:bg-white/5 hover:text-ink",
              )}
            >
              {active && !highlight ? (
                <motion.span
                  layoutId={wide ? "side-active-wide" : "side-active-rail"}
                  className="absolute inset-0 rounded-2xl bg-white/[0.07]"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              ) : null}
              {active && highlight ? (
                <motion.span
                  layoutId={wide ? "side-active-wide" : "side-active-rail"}
                  className="absolute inset-0 rounded-2xl bg-accent/20"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              ) : null}
              <span className="relative">
                <Icon
                  className={cn("size-[22px]", (active || highlight) && "text-accent")}
                  strokeWidth={active || highlight ? 2.4 : 2}
                />
                {item.badge === "unread" && unread > 0 ? (
                  <span className="absolute -top-1.5 -right-2 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-4 text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                ) : null}
              </span>
              <span className={cn("relative font-semibold", wide ? "text-[15px]" : "text-[11px]")}>
                {wide && highlight ? "Create character" : item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {wide ? (
        <Link
          href="/plans"
          className="mb-3 block rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-accent/40"
        >
          <span className="flex items-center gap-2 text-[13px] font-bold">
            <Crown className="size-4 text-accent" />
            {planId === "free" ? "Go Premium" : `${planInfo(planId).name} plan`}
          </span>
          <span className="mt-1.5 block text-xs leading-relaxed text-ink-2">
            {planId === "free"
              ? "Unlimited chats, clear photos and spicy mode."
              : `${daysLeft(sub.expiresAt)} days left on your plan.`}
          </span>
        </Link>
      ) : null}

      <Link
        href="/me"
        aria-current={isActive(pathname, "/me") ? "page" : undefined}
        className={cn(
          "flex items-center rounded-2xl transition-colors hover:bg-white/5",
          wide ? "gap-3 p-2.5" : "size-[68px] justify-center",
          isActive(pathname, "/me") && "bg-white/[0.07]",
        )}
      >
        <Avatar src={user?.photoURL} name={name} className="size-10" />
        {wide ? (
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{name}</span>
            <span className="block truncate text-xs text-ink-3">{user?.email || (user?.isAnonymous ? "Guest" : "Account")}</span>
          </span>
        ) : null}
      </Link>
    </aside>
  );
}
