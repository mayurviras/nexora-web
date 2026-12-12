"use client";

import { CharImage } from "@/components/ui/char-image";
import { Sheet } from "@/components/ui/sheet";

export function ImageViewer({ url, onClose }: { url: string | null; onClose: () => void }) {
  return (
    <Sheet open={Boolean(url)} onClose={onClose} title="Photo" height="full" size="lg" bodyClassName="!p-0 flex items-center justify-center bg-black">
      {url ? <CharImage raw src={url} alt="Photo" className="h-full min-h-[50dvh] w-full bg-black" imgClassName="object-contain" /> : null}
    </Sheet>
  );
}
