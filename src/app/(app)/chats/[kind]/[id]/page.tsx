"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { CharacterInfo } from "@/components/chat/character-info";
import { ChatLanguageGate } from "@/components/chat/chat-language-gate";
import { ChatView } from "@/components/chat/chat-view";
import { useWorkspace } from "@/components/layout/workspace-context";
import { Sheet } from "@/components/ui/sheet";
import { useTarget } from "@/hooks/use-catalog-views";
import type { ChatKind } from "@/lib/types";

export default function ChatPage() {
  const params = useParams<{ kind: string; id: string }>();
  const kind: ChatKind = params.kind === "s" ? "s" : "c";
  let id = params.id;
  try {
    id = decodeURIComponent(id);
  } catch {}
  const mode = useWorkspace();
  const framed = mode !== "mobile";
  const { target } = useTarget(kind, id);
  const [info, setInfo] = useState(false);

  return (
    <div key={`${kind}:${id}`} className="h-full animate-fade-in">
      <ChatLanguageGate>
        <ChatView
          kind={kind}
          id={id}
          framed={framed}
          hideInfo={mode === "three"}
          onInfo={mode === "one" || mode === "two" ? () => setInfo(true) : undefined}
        />
        {target && (mode === "one" || mode === "two") ? (
          <Sheet open={info} onClose={() => setInfo(false)} title={target.name} height="full">
            <CharacterInfo target={target} compact />
          </Sheet>
        ) : null}
      </ChatLanguageGate>
    </div>
  );
}
