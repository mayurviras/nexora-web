"use client";

import { Ban, ChevronRight, Flag, Flame, Share2, Trash2, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Textarea } from "@/components/ui/field";
import { ConfirmDialog, Sheet } from "@/components/ui/sheet";
import { REPORT_CHARACTER_OPTIONS, REPORT_MESSAGE_OPTIONS } from "@/lib/character-options";
import { loginHref } from "@/lib/nav";
import { chatHref } from "@/lib/targets";
import type { ChatTarget } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { blockCharacter, reportCharacter, reportMessage } from "@/services/safety";
import { deleteConversation } from "@/services/chatlist";
import { useAuth } from "@/stores/auth";
import { toast } from "@/stores/ui";

export function ReportSheet({
  open,
  onClose,
  target,
  message,
}: {
  open: boolean;
  onClose: () => void;
  target: ChatTarget;
  /** When set, a single message is reported. Otherwise the character is. */
  message?: string;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const options = message !== undefined ? REPORT_MESSAGE_OPTIONS : REPORT_CHARACTER_OPTIONS;

  const submit = async () => {
    if (!picked.length) {
      toast.error("Pick at least one reason.");
      return;
    }
    setBusy(true);
    try {
      const ticket =
        message !== undefined
          ? await reportMessage({ characterId: target.id, characterName: target.name, message, options: picked, comment })
          : await reportCharacter({ characterId: target.id, characterName: target.name, options: picked, comment });
      toast.success(`Ticket ${ticket.slice(0, 6).toUpperCase()}. Track it under Me, then Reports.`, "Report sent");
      setPicked([]);
      setComment("");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Could not send the report."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={busy ? () => {} : onClose}
      title={message !== undefined ? "Report message" : `Report ${target.name}`}
      subtitle="Tell us what is wrong. We review reports within 24 hours."
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" block onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button block onClick={submit} loading={busy}>
            Submit
          </Button>
        </div>
      }
    >
      {message ? (
        <p className="mb-4 line-clamp-3 rounded-2xl border border-line bg-surface-2 p-3 text-[13px] leading-relaxed text-ink-2">{message}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Chip
            key={option}
            active={picked.includes(option)}
            onClick={() => setPicked((list) => (list.includes(option) ? list.filter((o) => o !== option) : [...list, option]))}
          >
            {option}
          </Chip>
        ))}
      </div>
      <Textarea
        className="mt-4"
        placeholder="Add a comment (optional)"
        value={comment}
        maxLength={500}
        onChange={(event) => setComment(event.target.value)}
      />
    </Sheet>
  );
}

/**
 * Clear, block, report and share for one character. The host renders `element`
 * once and calls the actions from its own buttons.
 */
export function useCharacterActions(target: ChatTarget | null, options: { onCleared?: () => void } = {}) {
  const router = useRouter();
  const signedOut = useAuth((s) => s.status === "signed-out");
  const [dialog, setDialog] = useState<"" | "clear" | "block" | "report">("");
  const [busy, setBusy] = useState(false);
  const { onCleared } = options;

  const close = useCallback(() => setDialog(""), []);
  const requireLogin = useCallback(
    (next: () => void) => {
      if (signedOut) {
        router.push(loginHref(window.location.pathname));
        return;
      }
      next();
    },
    [router, signedOut],
  );

  const share = useCallback(async () => {
    if (!target) return;
    const url = `${window.location.origin}/character/${target.kind}/${encodeURIComponent(target.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: `${target.name} on Nexora`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied.");
      }
    } catch {}
  }, [target]);

  const element: ReactNode = target ? (
    <>
      <ConfirmDialog
        open={dialog === "clear"}
        danger
        title="Delete this chat?"
        text={`Your conversation with ${target.name} is deleted. This cannot be undone.`}
        confirmLabel="Delete chat"
        loading={busy}
        onClose={close}
        onConfirm={async () => {
          setBusy(true);
          try {
            await deleteConversation(target.kind, target.id);
            toast.success("Chat deleted.");
            setDialog("");
            onCleared?.();
            router.replace("/chats");
          } catch (error) {
            toast.error(errorMessage(error, "Could not delete the chat."));
          } finally {
            setBusy(false);
          }
        }}
      />
      <ConfirmDialog
        open={dialog === "block"}
        danger
        title={`Block ${target.name}?`}
        text="They disappear from Discover, scenes and your chat list. You can unblock under Me, then Reports and blocked."
        confirmLabel="Block"
        loading={busy}
        onClose={close}
        onConfirm={async () => {
          setBusy(true);
          try {
            await blockCharacter(target.id, target.name, target.image);
            toast.success(`${target.name} is blocked.`);
            setDialog("");
            router.replace("/chats");
          } catch (error) {
            toast.error(errorMessage(error, "Could not block this character."));
          } finally {
            setBusy(false);
          }
        }}
      />
      <ReportSheet open={dialog === "report"} onClose={close} target={target} />
    </>
  ) : null;

  return {
    element,
    share,
    askClear: () => requireLogin(() => setDialog("clear")),
    askBlock: () => requireLogin(() => setDialog("block")),
    askReport: () => requireLogin(() => setDialog("report")),
  };
}

function MenuRow({
  icon,
  label,
  tone,
  onClick,
  href,
}: {
  icon: ReactNode;
  label: string;
  tone?: "danger";
  onClick?: () => void;
  href?: string;
}) {
  const className =
    "flex w-full items-center gap-3.5 rounded-2xl px-3 py-3.5 text-left text-[15px] font-semibold transition-colors hover:bg-white/5 active:bg-white/8 " +
    (tone === "danger" ? "text-danger" : "text-ink");
  const body = (
    <>
      <span className="flex size-9 items-center justify-center rounded-xl bg-white/6">{icon}</span>
      <span className="flex-1">{label}</span>
      <ChevronRight className="size-4 text-ink-3" />
    </>
  );
  return href ? (
    <Link href={href} className={className} onClick={onClick}>
      {body}
    </Link>
  ) : (
    <button className={className} onClick={onClick}>
      {body}
    </button>
  );
}

export function CharacterMenuSheet({
  open,
  onClose,
  target,
  actions,
  showProfile = true,
  spicy,
}: {
  open: boolean;
  onClose: () => void;
  target: ChatTarget;
  actions: ReturnType<typeof useCharacterActions>;
  showProfile?: boolean;
  /** Adds the Spicy Chat row at the top. */
  spicy?: { on: boolean; busy?: boolean; onToggle: () => void };
}) {
  const run = (fn: () => void) => () => {
    onClose();
    fn();
  };
  return (
    <Sheet open={open} onClose={onClose} title={target.name} size="sm">
      <div className="-mx-2 pb-1">
        {spicy ? (
          <MenuRow
            icon={<Flame className="size-[18px] text-accent" />}
            label={
              spicy.busy
                ? "Updating Spicy Chat…"
                : spicy.on
                  ? "Turn off Spicy Chat"
                  : "Turn on Spicy Chat"
            }
            onClick={spicy.busy ? () => {} : run(spicy.onToggle)}
          />
        ) : null}
        {showProfile ? (
          <MenuRow icon={<UserIcon className="size-[18px]" />} label="View profile" onClick={onClose} href={`/character/${target.kind}/${encodeURIComponent(target.id)}`} />
        ) : null}
        <MenuRow icon={<Share2 className="size-[18px]" />} label="Share" onClick={run(actions.share)} />
        <MenuRow icon={<Trash2 className="size-[18px]" />} label="Delete chat" onClick={run(actions.askClear)} />
        <MenuRow icon={<Flag className="size-[18px]" />} label="Report" onClick={run(actions.askReport)} />
        <MenuRow icon={<Ban className="size-[18px]" />} label="Block" tone="danger" onClick={run(actions.askBlock)} />
      </div>
    </Sheet>
  );
}

export { chatHref };
