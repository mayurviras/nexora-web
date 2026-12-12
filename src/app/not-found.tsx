import Link from "next/link";
import { LogoMark } from "@/components/ui/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg p-6 text-center">
      <LogoMark className="size-14" />
      <h1 className="text-2xl font-extrabold">Page not found</h1>
      <p className="max-w-sm text-ink-2">The page you are looking for does not exist or has moved.</p>
      <Link href="/discover" className="mt-2 flex h-12 items-center rounded-2xl bg-accent px-6 font-bold text-white">
        Go to Nexora
      </Link>
    </div>
  );
}
