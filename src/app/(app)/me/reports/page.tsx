"use client";

import { ShieldOff, Ticket as TicketIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/char-image";
import { Badge } from "@/components/ui/chip";
import { EmptyState, Skeleton } from "@/components/ui/empty";
import { Segmented } from "@/components/ui/segmented";
import { errorMessage, formatDate } from "@/lib/utils";
import { loadTickets, unblockCharacter, type Ticket } from "@/services/safety";
import { useBlocked } from "@/stores/blocked";
import { toast } from "@/stores/ui";

const STATUS: Record<string, { label: string; tone: "warn" | "accent" | "ok" | "muted" }> = {
  open: { label: "Open", tone: "warn" },
  "in review": { label: "In review", tone: "accent" },
  in_review: { label: "In review", tone: "accent" },
  resolved: { label: "Resolved", tone: "ok" },
};

export default function ReportsPage() {
  const [tab, setTab] = useState<"tickets" | "blocked">("tickets");
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [error, setError] = useState("");
  const blocked = useBlocked((s) => s.list);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    loadTickets()
      .then(setTickets)
      .catch((e) => setError(errorMessage(e, "Could not load your tickets.")));
  }, []);

  return (
    <Page title="Reports and blocked" back="/me" enter="push" width="max-w-2xl">
      <Segmented
        value={tab}
        onChange={setTab}
        className="mt-1 mb-5 w-full"
        options={[
          { value: "tickets", label: "Tickets" },
          { value: "blocked", label: `Blocked${blocked.length ? ` (${blocked.length})` : ""}` },
        ]}
      />

      {tab === "tickets" ? (
        error ? (
          <EmptyState title="Could not load" text={error} />
        ) : tickets === null ? (
          <div className="space-y-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        ) : !tickets.length ? (
          <EmptyState icon={<TicketIcon className="size-7" />} title="No tickets" text="Reports you send and support requests appear here with their status." />
        ) : (
          <div className="space-y-3">
            {tickets.map((ticket) => {
              const status = STATUS[ticket.status.toLowerCase()] ?? { label: ticket.status, tone: "muted" as const };
              return (
                <article key={`${ticket.kind}${ticket.id}`} className="rounded-3xl border border-line bg-surface p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-ink-3">
                      {ticket.kind} · #{ticket.id.slice(0, 6).toUpperCase()}
                    </p>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                  <p className="mt-2 font-bold">{ticket.title}</p>
                  <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-ink-2">{ticket.detail}</p>
                  {ticket.createdAt ? <p className="mt-2 text-xs text-ink-3">{formatDate(ticket.createdAt)}</p> : null}
                </article>
              );
            })}
          </div>
        )
      ) : !blocked.length ? (
        <EmptyState icon={<ShieldOff className="size-7" />} title="Nobody blocked" text="Characters you block are hidden everywhere. You can bring them back here." />
      ) : (
        <div className="space-y-2.5">
          {blocked.map((item) => (
            <div key={item.characterId} className="flex items-center gap-3.5 rounded-3xl border border-line bg-surface p-3.5">
              <Avatar src={item.imageUrl} name={item.name} className="size-12" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{item.name}</p>
                {item.blockedAt ? <p className="text-xs text-ink-3">Blocked {formatDate(item.blockedAt)}</p> : null}
              </div>
              <Button
                size="sm"
                variant="secondary"
                loading={busy === item.characterId}
                onClick={async () => {
                  setBusy(item.characterId);
                  try {
                    await unblockCharacter(item.characterId);
                    toast.success(`${item.name} is unblocked.`);
                  } catch (e) {
                    toast.error(errorMessage(e, "Could not unblock."));
                  } finally {
                    setBusy("");
                  }
                }}
              >
                Unblock
              </Button>
            </div>
          ))}
        </div>
      )}
    </Page>
  );
}
