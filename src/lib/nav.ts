import { Clapperboard, Compass, Crown, MessageCircle, Sparkles, User, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the phone bottom bar. */
  mobile?: boolean;
  badge?: "unread";
}

export const NAV: NavItem[] = [
  { href: "/discover", label: "Discover", icon: Compass, mobile: true },
  { href: "/scenes", label: "Scenes", icon: Clapperboard, mobile: true },
  { href: "/chats", label: "Chats", icon: MessageCircle, mobile: true, badge: "unread" },
  { href: "/create", label: "Create", icon: Sparkles, mobile: true },
  { href: "/plans", label: "Premium", icon: Crown },
  { href: "/me", label: "Me", icon: User, mobile: true },
];

export const TAB_ROOTS = ["/discover", "/scenes", "/chats", "/create", "/me"];

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Phone screens that own the whole display (no bottom bar). */
export function isTabRoot(pathname: string) {
  return TAB_ROOTS.includes(pathname.replace(/\/$/, ""));
}

export function safeNext(value: string | null | undefined, fallback = "/discover") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

export function loginHref(next: string) {
  return `/login?next=${encodeURIComponent(next)}`;
}

/** Chat and other signed-in routes send unsigned visitors to login first. */
export function gatedHref(href: string, signedOut: boolean) {
  return signedOut ? loginHref(href) : href;
}
