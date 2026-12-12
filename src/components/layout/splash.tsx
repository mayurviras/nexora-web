import { LogoMark } from "@/components/ui/logo";

export function Splash({ label }: { label?: string }) {
  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center gap-5 bg-bg">
      <LogoMark className="size-16 animate-pulse" />
      {label ? <p className="text-sm text-ink-2">{label}</p> : null}
    </div>
  );
}
