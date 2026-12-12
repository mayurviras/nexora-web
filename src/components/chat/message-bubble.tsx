"use client";

import { Clock, EllipsisVertical, Lock, RotateCw } from "lucide-react";
import { memo, useRef, useState } from "react";
import { CharImage } from "@/components/ui/char-image";
import { imageUrl } from "@/lib/images";
import type { ChatMessage } from "@/lib/types";
import { clockTime, cn } from "@/lib/utils";
import { RichText } from "./rich-text";

interface Props {
  message: ChatMessage;
  mediaLocked: boolean;
  first: boolean;
  last: boolean;
  onMenu: (message: ChatMessage) => void;
  onRetry: (id: string) => void;
  onOpenImage: (url: string) => void;
  onUnlock: () => void;
}

function MessageBubbleImpl({ message, mediaLocked, first, last, onMenu, onRetry, onOpenImage, onUnlock }: Props) {
  const mine = message.role === "user";
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const [gifFailed, setGifFailed] = useState(false);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  // Touch long-press opens the message menu. Mouse users get a menu button and right click.
  const pressHandlers = mine
    ? {}
    : {
        onPointerDown: (event: React.PointerEvent) => {
          if (event.pointerType === "mouse") return;
          origin.current = { x: event.clientX, y: event.clientY };
          cancel();
          timer.current = setTimeout(() => {
            timer.current = null;
            navigator.vibrate?.(8);
            onMenu(message);
          }, 460);
        },
        onPointerMove: (event: React.PointerEvent) => {
          if (Math.abs(event.clientX - origin.current.x) > 8 || Math.abs(event.clientY - origin.current.y) > 8) cancel();
        },
        onPointerUp: cancel,
        onPointerCancel: cancel,
        onPointerLeave: cancel,
        onContextMenu: (event: React.MouseEvent) => {
          event.preventDefault();
          onMenu(message);
        },
      };

  const hasText = message.content.trim().length > 0;
  const failed = message.status === "failed";
  const sending = message.status === "sending";

  return (
    <div className={cn("group flex w-full flex-col", mine ? "items-end" : "items-start", first ? "mt-3" : "mt-1")}>
      <div className={cn("flex max-w-[86%] items-end gap-1.5", mine && "flex-row-reverse")}>
        <div
          {...pressHandlers}
          style={{ WebkitTouchCallout: "none" }}
          className={cn(
            "min-w-0 overflow-hidden text-[15px] leading-[1.5] break-words whitespace-pre-wrap",
            mine
              ? "bg-accent text-white"
              : "border border-line bg-surface-2 text-ink",
            hasText || !(message.imageUrl || (message.gifUrl && !gifFailed)) ? "px-3.5 py-2.5" : "p-1.5",
            "rounded-[20px]",
            mine ? (last ? "rounded-br-md" : "") : last ? "rounded-bl-md" : "",
            sending && "opacity-70",
            failed && "bg-danger/90",
          )}
        >
          {message.imageUrl ? (
            <button
              type="button"
              onClick={() => (mediaLocked ? onUnlock() : onOpenImage(imageUrl(message.imageUrl)))}
              className={cn("relative block w-[230px] max-w-full overflow-hidden rounded-2xl", hasText && "mb-2")}
              aria-label={mediaLocked ? "Unlock photo" : "Open photo"}
            >
              <CharImage src={message.imageUrl} alt="Photo" className="aspect-[3/4] w-full" imgClassName="object-cover" locked={mediaLocked} />
            </button>
          ) : null}
          {message.gifUrl && !gifFailed ? (
            <button
              type="button"
              onClick={() => (mediaLocked ? onUnlock() : onOpenImage(imageUrl(message.gifUrl)))}
              className={cn("relative block h-[150px] w-[220px] max-w-full overflow-hidden rounded-xl bg-surface-3", hasText && "mb-2")}
              aria-label={mediaLocked ? "Unlock GIF" : "Open GIF"}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl(message.gifUrl)}
                alt="GIF"
                loading="lazy"
                draggable={false}
                onError={() => setGifFailed(true)}
                className={cn("block size-full object-cover", mediaLocked && "scale-110 blur-xl brightness-75")}
              />
              {mediaLocked ? (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-center">
                  <span className="flex size-10 items-center justify-center rounded-full bg-black/55">
                    <Lock className="size-[18px]" />
                  </span>
                  <span className="text-xs font-bold">Unlock GIF</span>
                  <span className="px-3 text-[11px] text-white/80">Any paid plan plays it clear</span>
                </span>
              ) : null}
            </button>
          ) : null}
          {hasText ? <RichText text={message.content} /> : null}
        </div>

        {!mine ? (
          <button
            type="button"
            aria-label="Message options"
            onClick={() => onMenu(message)}
            className="mb-1 hidden size-7 shrink-0 items-center justify-center rounded-full text-ink-3 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/8 hover:text-ink md:flex"
          >
            <EllipsisVertical className="size-4" />
          </button>
        ) : null}
      </div>

      {failed ? (
        <button onClick={() => onRetry(message.id)} className="mt-1 flex items-center gap-1 text-xs font-semibold text-danger">
          <RotateCw className="size-3" /> Not sent. Tap to retry
        </button>
      ) : last ? (
        <span className="mt-1 flex items-center gap-1 px-1 text-[11px] text-ink-3">
          {sending ? <Clock className="size-3" /> : null}
          {sending ? "Sending" : clockTime(message.timestamp)}
        </span>
      ) : null}
    </div>
  );
}

export const MessageBubble = memo(MessageBubbleImpl);
