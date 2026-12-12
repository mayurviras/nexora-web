"use client";

import { ArrowUp } from "lucide-react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface ChatInputHandle {
  focus(): void;
  setText(value: string): void;
}

interface Props {
  disabled?: boolean;
  placeholder?: string;
  onSend: (text: string) => Promise<boolean> | boolean;
}

/** Message box that grows with the text. Enter sends on desktop, Shift+Enter adds a line. */
export const ChatInput = forwardRef<ChatInputHandle, Props>(function ChatInput({ disabled, placeholder, onSend }, ref) {
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const sending = useRef(false);

  const resize = useCallback(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, []);

  useEffect(resize, [text, resize]);

  useImperativeHandle(ref, () => ({
    focus: () => area.current?.focus({ preventScroll: true }),
    setText: (value) => setText(value),
  }));

  const submit = async () => {
    const value = text.trim();
    if (!value || sending.current || disabled) return;
    sending.current = true;
    // Focus has to stay inside this tap. Refocusing after an await is ignored on iPhones and the keyboard would close.
    area.current?.focus({ preventScroll: true });
    setText("");
    try {
      const ok = await onSend(value);
      if (!ok) setText((current) => current || value);
    } finally {
      sending.current = false;
    }
  };

  const canSend = text.trim().length > 0 && !disabled;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex items-end gap-2.5"
    >
      <textarea
        ref={area}
        rows={1}
        value={text}
        disabled={disabled}
        maxLength={2000}
        placeholder={placeholder ?? "Type a message"}
        aria-label="Message"
        enterKeyHint="send"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          // Phones keep Enter as a new line; the send button sends.
          if (window.matchMedia("(pointer: coarse)").matches) return;
          event.preventDefault();
          submit();
        }}
        className="max-h-[132px] min-h-11 flex-1 resize-none rounded-[22px] border border-line bg-surface-2 px-4 py-[11px] leading-[1.45] text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-accent/60"
      />
      <button
        type="submit"
        aria-label="Send message"
        // Pressing send must not take focus from the box, or the keyboard drops.
        onMouseDown={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (event.pointerType !== "mouse") event.preventDefault();
        }}
        disabled={!canSend}
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full transition-[background,transform,opacity] duration-150 active:scale-90",
          canSend ? "bg-accent text-white" : "bg-surface-3 text-ink-3",
        )}
      >
        <ArrowUp className="size-5" strokeWidth={2.6} />
      </button>
    </form>
  );
});
