"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SettingsGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mb-5">
      {title ? <h2 className="mb-2 px-2 text-[12px] font-bold tracking-wider text-ink-3 uppercase">{title}</h2> : null}
      <div className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">{children}</div>
    </section>
  );
}

export function SettingsRow({
  icon,
  label,
  detail,
  href,
  onClick,
  tone,
  external,
  chevron = true,
}: {
  icon: ReactNode;
  label: string;
  detail?: string;
  href?: string;
  onClick?: () => void;
  tone?: "danger";
  external?: boolean;
  chevron?: boolean;
}) {
  const className = cn(
    "flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04] active:bg-white/[0.07]",
    tone === "danger" ? "text-danger" : "text-ink",
  );
  const body = (
    <>
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", tone === "danger" ? "bg-danger/12" : "bg-white/7")}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{label}</span>
        {detail ? <span className="mt-0.5 block truncate text-xs text-ink-3">{detail}</span> : null}
      </span>
      {chevron ? <ChevronRight className="size-4 shrink-0 text-ink-3" /> : null}
    </>
  );
  if (href) {
    return external ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {body}
      </a>
    ) : (
      <Link href={href} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <button className={className} onClick={onClick}>
      {body}
    </button>
  );
}
