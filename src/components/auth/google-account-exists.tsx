"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";

export function GoogleAccountExistsDialog({
  open,
  loading,
  onSwitch,
  onClose,
}: {
  open: boolean;
  loading?: boolean;
  onSwitch: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={loading ? () => {} : onClose}
      size="sm"
      dismissible={!loading}
      footer={
        <div className="space-y-2.5">
          <Button size="lg" block loading={loading} onClick={onSwitch}>
            Log out guest and sign in with Google
          </Button>
          <Button variant="ghost" block disabled={loading} onClick={onClose}>
            Stay as guest
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center px-1 py-3 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-warn/15 text-warn">
          <CircleAlert className="size-7" />
        </div>
        <h2 className="mt-4 text-xl font-bold">This Google account is already in use</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          That Google account already belongs to another Nexora account. Your current guest chats and plan stay on this
          browser only, and they cannot be merged into the existing Google account.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-ink-2">
          If you continue, we will log out of this guest account and sign you in with Google instead.
        </p>
      </div>
    </Sheet>
  );
}
