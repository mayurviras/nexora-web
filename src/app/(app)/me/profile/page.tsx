"use client";

import { Camera } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/char-image";
import { Field, Input } from "@/components/ui/field";
import { resizeImage } from "@/lib/image-resize";
import { errorMessage } from "@/lib/utils";
import { updateProfileDetails } from "@/services/auth";
import { useAuth } from "@/stores/auth";
import { toast } from "@/stores/ui";

export default function EditProfilePage() {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const profile = useAuth((s) => s.profile);
  const [name, setName] = useState(profile.name || user?.displayName || "");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      const resized = await resizeImage(file, 512);
      setPhoto(resized);
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(resized);
      });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const save = async () => {
    if (name.trim().length < 2) return toast.error("Enter your name.");
    setBusy(true);
    try {
      await updateProfileDetails({ name, photo });
      toast.success("Profile saved.");
      router.back();
    } catch (error) {
      toast.error(errorMessage(error, "Could not save your profile."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Edit profile" back="/me" enter="push" width="max-w-xl">
      <div className="mt-4 flex flex-col items-center">
        <button onClick={() => input.current?.click()} className="group relative" aria-label="Change photo">
          {preview ? (
            <Avatar raw src={preview} name={name} className="size-28" />
          ) : (
            <Avatar src={user?.photoURL || profile.profilePhotoUrl} name={name || "N"} className="size-28" />
          )}
          <span className="absolute right-0 bottom-0 flex size-9 items-center justify-center rounded-full border-2 border-bg bg-accent text-white">
            <Camera className="size-4" />
          </span>
        </button>
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      <div className="mt-8 space-y-5">
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" />
        </Field>
        <Field label="Email" hint="Your sign-in email cannot be changed here.">
          <Input value={user?.email ?? ""} disabled placeholder="No email on this account" />
        </Field>
      </div>
      <Button size="lg" block className="mt-8" loading={busy} onClick={save}>
        Save
      </Button>
    </Page>
  );
}
