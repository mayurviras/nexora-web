"use client";

import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { IconButton } from "@/components/ui/button";
import { useScrollMemory } from "@/hooks/use-scroll-memory";
import { cn } from "@/lib/utils";

export function useGoBack(fallback: string) {
  const router = useRouter();
  return () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push(fallback);
  };
}

export function BackButton({ fallback = "/discover", className }: { fallback?: string; className?: string }) {
  const back = useGoBack(fallback);
  return (
    <IconButton label="Back" onClick={back} className={cn("-ml-2", className)}>
      <ChevronLeft className="size-6" />
    </IconButton>
  );
}

interface PageProps {
  children: ReactNode;
  /** Large title shown in the header. */
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  /** Show a back button (detail screens). */
  back?: string | boolean;
  width?: string;
  enter?: "fade" | "push";
  scrollKey?: string;
  className?: string;
  /** Extra header content under the title (filters, search). */
  toolbar?: ReactNode;
}

/**
 * One screen: a scrolling column with a sticky header. Detail screens slide in
 * from the right, tab screens fade in, and the scroll spot is remembered.
 */
export function Page({
  children,
  title,
  subtitle,
  actions,
  back,
  width = "max-w-6xl",
  enter = "fade",
  scrollKey,
  className,
  toolbar,
}: PageProps) {
  const ref = useScrollMemory<HTMLDivElement>(true, scrollKey);
  return (
    <div className={cn("h-full", enter === "push" ? "animate-push-in" : "animate-fade-in")}>
      <div ref={ref} className="scroll-area h-full">
        {title || actions || back ? (
          <header className="sticky top-0 z-10 border-b border-line/0 bg-bg/88 pt-safe backdrop-blur-xl">
            <div className={cn("mx-auto flex w-full items-center gap-2 px-4 pt-3 pb-3 md:px-8 md:pt-6", width)}>
              {back ? <BackButton fallback={typeof back === "string" ? back : "/discover"} /> : null}
              <div className="min-w-0 flex-1">
                {title ? (
                  <h1 className={cn("truncate font-bold tracking-tight", back ? "text-lg md:text-2xl" : "text-[26px] md:text-3xl")}>
                    {title}
                  </h1>
                ) : null}
                {subtitle ? <p className="mt-0.5 truncate text-sm text-ink-2">{subtitle}</p> : null}
              </div>
              {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
            </div>
            {toolbar ? <div className={cn("mx-auto w-full px-4 pb-3 md:px-8", width)}>{toolbar}</div> : null}
          </header>
        ) : null}
        <div className={cn("mx-auto w-full px-4 pb-10 md:px-8", width, className)}>{children}</div>
      </div>
    </div>
  );
}
