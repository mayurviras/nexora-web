"use client";

import { FrameWelcome } from "@/components/chat/frame-welcome";
import { ConversationList } from "@/components/chat/conversation-list";
import { Page } from "@/components/layout/page";
import { useLayout } from "@/hooks/use-media";

export default function ChatsPage() {
  const layout = useLayout();
  if (layout !== "mobile") return <FrameWelcome />;
  return (
    <Page title="Chats" width="max-w-2xl" className="px-0 md:px-0">
      <ConversationList swipe />
    </Page>
  );
}
