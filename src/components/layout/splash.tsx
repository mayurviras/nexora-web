"use client";

import { motion } from "framer-motion";
import { LogoMark } from "@/components/ui/logo";

export function Splash({ label }: { label?: string }) {
  return (
    <div className="relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden bg-bg">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(255,61,127,0.18),transparent_55%)]"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.86 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        className="relative flex flex-col items-center gap-6 px-6"
      >
        <div className="relative">
          <LogoMark className="size-16" />
          <motion.span
            aria-hidden
            className="absolute -inset-3 rounded-full border border-accent/35"
            animate={{ scale: [1, 1.18, 1], opacity: [0.55, 0.15, 0.55] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-base font-semibold tracking-tight text-ink">Getting Nexora ready</p>
          <p className="min-h-5 text-sm text-ink-2">{label || "Just a moment…"}</p>
          <div className="mt-1 flex items-center gap-1.5" aria-hidden>
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="size-1.5 rounded-full bg-accent"
                animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
