"use client";

import { Mail, MessageCircle, Phone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SettingsGroup, SettingsRow } from "@/components/features/settings";
import { Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SUPPORT } from "@/lib/config";
import { errorMessage } from "@/lib/utils";
import { submitSupportTicket } from "@/services/safety";
import { toast } from "@/stores/ui";

export default function SupportPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (title.trim().length < 3) return toast.error("Add a short title.");
    if (description.trim().length < 10) return toast.error("Tell us a little more.");
    setBusy(true);
    try {
      await submitSupportTicket(title, description);
      toast.success("We got your message and will reply by email.", "Ticket sent");
      router.back();
    } catch (error) {
      toast.error(errorMessage(error, "Could not send your ticket."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Contact support" back="/me" enter="push" width="max-w-xl">
      <div className="mt-1 space-y-5">
        <Field label="What do you need help with?">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short title" maxLength={80} />
        </Field>
        <Field label="Details">
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={6} placeholder="Tell us what happened." maxLength={1500} />
        </Field>
        <Button size="lg" block loading={busy} onClick={submit}>
          Send ticket
        </Button>
      </div>

      <div className="mt-10">
        <SettingsGroup title="Or reach us directly">
          <SettingsRow icon={<Mail className="size-[18px]" />} label="Email" detail={SUPPORT.email} href={`mailto:${SUPPORT.email}`} external />
          <SettingsRow icon={<MessageCircle className="size-[18px]" />} label="WhatsApp" detail={SUPPORT.phoneLabel} href={SUPPORT.whatsapp} external />
          <SettingsRow icon={<Phone className="size-[18px]" />} label="Call" detail={SUPPORT.phoneLabel} href={`tel:${SUPPORT.phone}`} external />
        </SettingsGroup>
      </div>
    </Page>
  );
}
