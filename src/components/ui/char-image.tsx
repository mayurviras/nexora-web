"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { imageUrl } from "@/lib/images";
import { cn, initials } from "@/lib/utils";

interface Props {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  /** Show a blurred, locked preview. */
  locked?: boolean;
  priority?: boolean;
  /** When true the path is used as is. */
  raw?: boolean;
}

/** Character photo with a quiet placeholder and a soft fade-in. */
export function CharImage({ src, alt, className, imgClassName, locked, priority, raw }: Props) {
  const url = raw ? src || "" : imageUrl(src);
  const [state, setState] = useState<{ url: string; status: "loading" | "ok" | "error" }>({ url, status: "loading" });
  const status = state.url === url ? state.status : "loading";

  return (
    <div className={cn("relative overflow-hidden bg-surface-2", className)}>
      {url && status !== "error" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={url}
          src={url}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onLoad={() => setState({ url, status: "ok" })}
          onError={() => setState({ url, status: "error" })}
          className={cn(
            "size-full object-cover transition-[opacity,filter,transform] duration-500",
            status === "ok" ? "opacity-100" : "opacity-0",
            locked && "scale-110 blur-xl brightness-75",
            imgClassName,
          )}
        />
      ) : null}
      {status !== "ok" ? (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center text-lg font-semibold text-ink-3",
            status === "loading" && url ? "skeleton" : "bg-surface-2",
          )}
          aria-hidden
        >
          {status === "error" || !url ? initials(alt) : null}
        </div>
      ) : null}
      {locked ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-black/55 backdrop-blur">
            <Lock className="size-5 text-white" />
          </span>
        </div>
      ) : null}
    </div>
  );
}

export function Avatar({ src, name, className, raw }: { src?: string | null; name: string; className?: string; raw?: boolean }) {
  return <CharImage src={src} alt={name} raw={raw} className={cn("size-11 shrink-0 rounded-full", className)} />;
}
