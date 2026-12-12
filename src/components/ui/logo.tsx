import Image from "next/image";
import icon from "@/assets/nexora-icon.png";
import { cn } from "@/lib/utils";

/** The Nexora app icon, the same artwork as the store listing. */
export function LogoMark({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src={icon}
      alt=""
      aria-hidden
      priority={priority}
      sizes="96px"
      className={cn("size-10 rounded-[22%] object-cover", className)}
    />
  );
}

export function Wordmark({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-bold tracking-tight", className)}>
      <LogoMark className={size === "lg" ? "size-12" : size === "sm" ? "size-7" : "size-9"} />
      <span className={size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-xl"}>Nexora</span>
    </span>
  );
}
