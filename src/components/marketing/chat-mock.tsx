"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Line = { from: "her" | "me"; text: string; action?: string };

type Conversation = {
  label: string;
  name: string;
  status: string;
  lines: Line[];
};

/** Sample chats in a few languages. They are written for the page and use no real profile. */
const CONVERSATIONS: Conversation[] = [
  {
    label: "English",
    name: "Aria",
    status: "Online now",
    lines: [
      { from: "her", text: "You're finally here 😊 I was just thinking about you." },
      { from: "me", text: "Were you? What about?" },
      { from: "her", action: "smiles", text: "How your day went. Tell me everything." },
      { from: "me", text: "Long day. I just wanted to talk to you." },
      { from: "her", text: "Then stay a while. I'm all yours tonight 💜" },
    ],
  },
  {
    label: "Hinglish",
    name: "Riya",
    status: "Online now",
    lines: [
      { from: "her", text: "Finally! Main kab se wait kar rahi thi 😊" },
      { from: "me", text: "Miss kiya mujhe?" },
      { from: "her", action: "smiles", text: "Thoda sa... Ab batao, aaj ka din kaisa tha?" },
      { from: "me", text: "Long. Bas tumse baat karni thi." },
      { from: "her", text: "Toh chalo, chai lo aur sab bata do ☕" },
    ],
  },
  {
    label: "Español",
    name: "Sofía",
    status: "En línea",
    lines: [
      { from: "her", text: "¡Por fin llegas! Te estaba esperando 😊" },
      { from: "me", text: "¿Me echaste de menos?" },
      { from: "her", action: "sonríe", text: "Un poquito… Cuéntame, ¿cómo fue tu día?" },
      { from: "me", text: "Largo. Solo quería hablar contigo." },
      { from: "her", text: "Pues ven, siéntate conmigo y cuéntamelo todo 💜" },
    ],
  },
  {
    label: "Français",
    name: "Léa",
    status: "En ligne",
    lines: [
      { from: "her", text: "Enfin te voilà ! Je pensais à toi 😊" },
      { from: "me", text: "Vraiment ? À quoi tu pensais ?" },
      { from: "her", action: "sourit", text: "À ta journée. Raconte-moi tout." },
      { from: "me", text: "Longue. J'avais juste envie de te parler." },
      { from: "her", text: "Alors reste un peu avec moi, ce soir je suis toute à toi 🌙" },
    ],
  },
];

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * A phone with a chat that plays itself, then moves on to the next language.
 * It is a picture of the product, not real data.
 */
export function ChatMock({ className, phoneClassName, showTabs = true }: { className?: string; phoneClassName?: string; showTabs?: boolean }) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState({ index: 0, shown: 0 });
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const lines = CONVERSATIONS[index].lines;
    if (reduced) {
      setProgress({ index, shown: lines.length });
      setTyping(false);
      const timer = setTimeout(() => setIndex((value) => (value + 1) % CONVERSATIONS.length), 6000);
      return () => clearTimeout(timer);
    }

    let stopped = false;
    (async () => {
      setTyping(false);
      await wait(700);
      for (let n = 0; n < lines.length; n++) {
        if (stopped) return;
        const line = lines[n];
        if (line.from === "her") {
          setTyping(true);
          await wait(850 + Math.min(line.text.length * 14, 800));
          if (stopped) return;
          setTyping(false);
        } else {
          await wait(950);
          if (stopped) return;
        }
        setProgress({ index, shown: n + 1 });
        await wait(450);
      }
      await wait(2600);
      if (!stopped) setIndex((value) => (value + 1) % CONVERSATIONS.length);
    })();

    return () => {
      stopped = true;
    };
  }, [index, reduced]);

  const convo = CONVERSATIONS[index];
  const shown = progress.index === index ? progress.shown : 0;

  return (
    <div className={cn("flex flex-col items-center gap-6", className)}>
      <div className={cn("w-[300px] rounded-[44px] bg-[#0a0c12] p-2 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/12", phoneClassName)}>
        <div className="overflow-hidden rounded-[36px] bg-bg">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={index}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
                <span className="grid size-9 place-items-center rounded-full bg-accent/18 text-sm font-bold text-accent-soft">
                  {convo.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-tight font-bold">{convo.name}</p>
                  <p className="text-[11px] text-ink-3">{typing ? "typing…" : convo.status}</p>
                </div>
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-2">{convo.label}</span>
              </div>

              <div className="flex h-[330px] flex-col justify-end gap-2.5 overflow-hidden px-3.5 py-4 text-[13px] leading-snug">
                <AnimatePresence initial={false}>
                  {convo.lines.slice(0, shown).map((line, i) => (
                    <motion.p
                      key={i}
                      layout
                      initial={{ opacity: 0, y: 14, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className={cn(
                        "max-w-[82%] px-3.5 py-2.5",
                        line.from === "her"
                          ? "origin-bottom-left rounded-[18px] rounded-bl-md border border-line bg-surface-2"
                          : "ml-auto origin-bottom-right rounded-[18px] rounded-br-md bg-accent text-white",
                      )}
                    >
                      {line.action ? <span className="rp-action">{line.action} </span> : null}
                      {line.text}
                    </motion.p>
                  ))}
                  {typing ? (
                    <motion.div
                      key="typing"
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: 0.12 } }}
                      className="flex w-fit items-center gap-1.5 rounded-[18px] rounded-bl-md border border-line bg-surface-2 px-3.5 py-3"
                    >
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="size-1.5 animate-[dot_1.2s_ease-in-out_infinite] rounded-full bg-ink-2"
                          style={{ animationDelay: `${i * 0.16}s` }}
                        />
                      ))}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center gap-2 border-t border-line px-3 py-3">
            <span className="flex-1 rounded-full bg-surface-2 px-4 py-2.5 text-[13px] text-ink-3">Message</span>
            <span className="size-9 rounded-full bg-accent" />
          </div>
        </div>
      </div>

      {showTabs ? (
        <div className="flex flex-wrap items-center justify-center gap-1.5" role="tablist" aria-label="Chat language">
          {CONVERSATIONS.map((item, i) => (
            <button
              key={item.label}
              role="tab"
              aria-selected={i === index}
              onClick={() => setIndex(i)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                i === index ? "border-accent/50 bg-accent/15 text-accent-soft" : "border-line text-ink-3 hover:text-ink-2",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
