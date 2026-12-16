"use client";

import {
  Crown,
  FileText,
  Flag,
  Globe,
  LifeBuoy,
  LogOut,
  Pencil,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SettingsGroup, SettingsRow } from "@/components/features/settings";
import { Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/char-image";
import { Badge } from "@/components/ui/chip";
import { ConfirmDialog } from "@/components/ui/sheet";
import { PLAY_STORE_URL } from "@/lib/config";
import { LANGUAGES } from "@/lib/languages";
import { daysLeft, errorMessage, formatDate } from "@/lib/utils";
import { GoogleIcon } from "@/components/marketing/google-icon";
import { GoogleAccountExistsDialog } from "@/components/auth/google-account-exists";
import { deleteAccount, linkGuestWithGoogle, signOut, switchGuestToExistingGoogle } from "@/services/auth";
import { useAuth } from "@/stores/auth";
import { activePlanId, usePlan } from "@/stores/plan";
import { toast } from "@/stores/ui";
import { planInfo } from "@/lib/plans";

export default function MePage() {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const profile = useAuth((s) => s.profile);
  const sub = usePlan((s) => s.sub);
  const planId = activePlanId(sub);
  const [confirm, setConfirm] = useState<"" | "signout" | "delete">("");
  const [busy, setBusy] = useState(false);
  const [linking, setLinking] = useState(false);
  const [existsOpen, setExistsOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  const linkGoogle = async () => {
    setLinking(true);
    try {
      const outcome = await linkGuestWithGoogle();
      if (outcome === "canceled") return;
      if (outcome === "already-in-use") {
        setExistsOpen(true);
        return;
      }
      if (outcome === "redirect") {
        toast.info("Finish signing in with Google in the new window.");
        return;
      }
      toast.success("Google linked. Your account is saved across devices.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not link Google. Please try again."));
    } finally {
      setLinking(false);
    }
  };

  const switchGoogle = async () => {
    setSwitching(true);
    try {
      const outcome = await switchGuestToExistingGoogle();
      if (outcome === "canceled") return;
      setExistsOpen(false);
    } catch (error) {
      toast.error(errorMessage(error, "Could not sign in with Google. Please try again."));
    } finally {
      setSwitching(false);
    }
  };

  const name = profile.name || user?.displayName || "Guest";
  const language = LANGUAGES.find((l) => l.code === profile.preferred_language)?.name ?? profile.preferred_language_name ?? "Not set";

  const share = async () => {
    const data = { title: "Nexora", text: "Chat with interesting profiles who match your vibe — plus realistic scenes on Nexora.", url: window.location.origin };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        toast.success("Link copied.");
      }
    } catch {}
  };

  const leave = async (action: "signout" | "delete") => {
    setBusy(true);
    try {
      if (action === "delete") await deleteAccount();
      else await signOut();
      router.replace("/");
    } catch (error) {
      toast.error(errorMessage(error, action === "delete" ? "Could not delete your account." : "Could not sign out."));
      setBusy(false);
      setConfirm("");
    }
  };

  return (
    <Page title="Me" width="max-w-2xl" className="pt-2">
      <section className="mb-5 flex items-center gap-4 rounded-3xl border border-line bg-surface p-5">
        <Avatar src={user?.photoURL || profile.profilePhotoUrl} name={name} className="size-[68px]" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xl font-bold">{name}</p>
          <p className="truncate text-sm text-ink-2">{user?.email || (user?.isAnonymous ? "Guest account" : "")}</p>
        </div>
        <Link href="/me/profile">
          <Button variant="secondary" size="sm" icon={<Pencil className="size-3.5" />}>
            Edit
          </Button>
        </Link>
      </section>

      <Link
        href="/plans"
        className="mb-6 flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 transition-colors hover:border-accent/40"
      >
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-accent-soft">
          <Crown className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-bold">
            {planId === "free" ? "Free plan" : `${planInfo(planId).name} plan`}
            {planId !== "free" ? <Badge tone="ok">Active</Badge> : null}
          </p>
          <p className="mt-0.5 text-sm text-ink-2">
            {planId === "free" ? "Unlimited chats, clear photos and more from ₹99." : `Until ${formatDate(sub.expiresAt)} · ${daysLeft(sub.expiresAt)} days left`}
          </p>
        </div>
        <span className="text-sm font-semibold text-accent-soft">{planId === "free" ? "Upgrade" : "Extend"}</span>
      </Link>

      {user?.isAnonymous ? (
        <button
          type="button"
          onClick={linkGoogle}
          disabled={linking}
          className="mb-6 flex w-full items-center gap-4 rounded-3xl border border-line bg-surface p-5 text-left transition-colors hover:border-accent/40 disabled:opacity-60"
        >
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white">
            {linking ? (
              <span className="size-5 animate-spin rounded-full border-2 border-[#1f1f1f]/30 border-t-[#1f1f1f]" />
            ) : (
              <GoogleIcon className="size-6" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold">Sign in with Google</p>
            <p className="mt-0.5 text-sm text-ink-2">
              You&apos;re on a guest account. Link Google to keep chats and plans on every device.
            </p>
          </div>
        </button>
      ) : null}

      <SettingsGroup title="Account">
        <SettingsRow icon={<Globe className="size-[18px]" />} label="Language" detail={language} href="/me/language" />
        <SettingsRow icon={<Sparkles className="size-[18px]" />} label="My characters" detail="Manage characters you created" href="/create" />
      </SettingsGroup>

      <SettingsGroup title="Safety and help">
        <SettingsRow icon={<Flag className="size-[18px]" />} label="Reports and blocked" detail="Track tickets, unblock characters" href="/me/reports" />
        <SettingsRow icon={<LifeBuoy className="size-[18px]" />} label="Contact support" href="/me/support" />
      </SettingsGroup>

      <SettingsGroup title="About">
        <SettingsRow icon={<ShieldCheck className="size-[18px]" />} label="User guidelines" href="/legal/guidelines" />
        <SettingsRow icon={<FileText className="size-[18px]" />} label="Privacy policy" href="/legal/privacy" />
        <SettingsRow icon={<Smartphone className="size-[18px]" />} label="Get the Android app" href={PLAY_STORE_URL} external />
        <SettingsRow icon={<Share2 className="size-[18px]" />} label="Share Nexora" onClick={share} chevron={false} />
      </SettingsGroup>

      <SettingsGroup>
        <SettingsRow icon={<LogOut className="size-[18px]" />} label="Sign out" onClick={() => setConfirm("signout")} chevron={false} />
        <SettingsRow icon={<Trash2 className="size-[18px]" />} label="Delete account" tone="danger" onClick={() => setConfirm("delete")} chevron={false} />
      </SettingsGroup>

      <p className="pb-4 text-center text-xs text-ink-3">Nexora web · 18+ only</p>

      <ConfirmDialog
        open={confirm === "signout"}
        title="Sign out?"
        text="Your chats and plan stay saved on your account."
        confirmLabel="Sign out"
        loading={busy}
        onClose={() => setConfirm("")}
        onConfirm={() => leave("signout")}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        danger
        title="Delete your account?"
        text="Your profile and sign-in are removed for good. Chats you had cannot be restored. You may be asked to sign in again to confirm."
        confirmLabel="Delete account"
        loading={busy}
        onClose={() => setConfirm("")}
        onConfirm={() => leave("delete")}
      />
      <GoogleAccountExistsDialog
        open={existsOpen}
        loading={switching}
        onSwitch={switchGoogle}
        onClose={() => setExistsOpen(false)}
      />
    </Page>
  );
}
