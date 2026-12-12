import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-5 animate-spin text-accent", className)} aria-label="Loading" />;
}

export function CenterSpinner({ label }: { label?: string }) {
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-3 text-sm text-ink-2">
      <Spinner className="size-7" />
      {label ? <p>{label}</p> : null}
    </div>
  );
}
