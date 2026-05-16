"use client";
import { useVoiceChat } from "@/hooks/use-voice-chat";

import { ChatComposer } from "./chat-composer";
import { ChatHeader } from "./chat-header";
import { MessageList } from "./message-list";

interface VoiceChatProps {
  modelName: string;
}

export const VoiceChat = ({ modelName }: VoiceChatProps) => {
  const voice = useVoiceChat();
  const isBusy = voice.status === "submitted" || voice.status === "streaming";

  return (
    <div className="flex h-svh flex-col bg-background text-foreground">
      <ChatHeader modelName={modelName} />
      <MessageList
        messages={voice.messages}
        modelName={modelName}
        onSpeak={voice.speak}
        status={voice.status}
      />
      <ChatComposer
        chatError={voice.error}
        isBusy={isBusy}
        onSubmit={voice.send}
        speaking={voice.speaking}
      />
    </div>
  );
};
