"use client";

import { Crown } from "lucide-react";
import Link from "next/link";

export function PlanBadgeLink() {
  return (
    <Link
      href="/plans"
      className="flex h-9 items-center gap-1.5 rounded-full bg-accent/15 px-3 text-xs font-bold text-accent-soft transition-colors hover:bg-accent/25"
    >
      <Crown className="size-3.5" />
      Premium
    </Link>
  );
}
