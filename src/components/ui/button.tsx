"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "soft" | "outline";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
  icon?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-[#ff5590] active:bg-accent-deep shadow-[0_6px_20px_-8px_rgb(255_61_127/0.7)]",
  secondary: "bg-surface-2 text-ink border border-line hover:bg-surface-3 active:bg-surface-3",
  outline: "border border-line-strong text-ink hover:bg-white/5 active:bg-white/10",
  ghost: "text-ink-2 hover:text-ink hover:bg-white/5 active:bg-white/10",
  soft: "bg-accent/12 text-accent-soft hover:bg-accent/20 active:bg-accent/25",
  danger: "bg-danger/15 text-danger hover:bg-danger/25 active:bg-danger/30",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] rounded-xl gap-1.5",
  md: "h-11 px-5 text-sm rounded-2xl gap-2",
  lg: "h-[52px] px-6 text-[15px] rounded-2xl gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, block, icon, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "relative inline-flex select-none items-center justify-center font-semibold transition-[background,transform,opacity,color] duration-150 active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100",
        variants[variant],
        sizes[size],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-[18px] animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export const IconButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: "plain" | "glass" | "surface" }
>(function IconButton({ label, tone = "plain", className, children, ...rest }, ref) {
  return (
    <button
      ref={ref}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-ink transition-[background,transform] duration-150 active:scale-90 disabled:opacity-40",
        tone === "plain" && "hover:bg-white/8 active:bg-white/12",
        tone === "glass" && "bg-black/45 backdrop-blur-md hover:bg-black/60",
        tone === "surface" && "bg-surface-2 border border-line hover:bg-surface-3",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
