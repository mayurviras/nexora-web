"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUI } from "@/stores/ui";

const icons = {
  success: <CheckCircle2 className="size-5 shrink-0 text-ok" />,
  error: <AlertCircle className="size-5 shrink-0 text-danger" />,
  info: <Info className="size-5 shrink-0 text-accent-soft" />,
};

export function ToastHost() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[200] flex flex-col items-center gap-2 px-4 pt-[calc(var(--safe-top)+12px)]">
      <AnimatePresence>
        {toasts.map((item) => (
          <motion.button
            key={item.id}
            layout
            initial={{ opacity: 0, y: -24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
            onClick={() => dismiss(item.id)}
            role="status"
            className={cn(
              "pointer-events-auto flex w-full max-w-[420px] items-start gap-3 rounded-2xl border border-line-strong bg-surface-3 px-4 py-3 text-left shadow-2xl",
            )}
          >
            {icons[item.kind]}
            <span className="min-w-0 flex-1">
              {item.title ? <span className="block text-sm font-bold">{item.title}</span> : null}
              <span className="block text-sm leading-snug text-ink-2">{item.message}</span>
            </span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
