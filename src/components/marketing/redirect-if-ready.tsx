"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/stores/auth";

/** Returning visitors skip the marketing page and land in the app. */
export function RedirectIfReady({ to = "/discover" }: { to?: string }) {
  const status = useAuth((s) => s.status);
  const router = useRouter();
  useEffect(() => {
    if (status === "ready") router.replace(to);
  }, [status, router, to]);
  return null;
}
