import type { UIMessage } from "ai";

import { ScrollArea } from "@/components/ui/scroll-area";
import { useAutoScroll } from "@/hooks/use-auto-scroll";
import { getMessageText, getToolParts } from "@/lib/messages";

import { AssistantMessage } from "./assistant-message";
import { EmptyState } from "./empty-state";
import { UserMessage } from "./user-message";

interface MessageListProps {
  messages: UIMessage[];
  modelName: string;
  onSpeak: (text: string) => void;
  status: string;
}

export const MessageList = ({
  messages,
  modelName,
  onSpeak,
  status,
}: MessageListProps) => {
  const scrollRef = useAutoScroll<HTMLDivElement>([messages.length, status]);
  const isEmpty = messages.length === 0;

  return (
    <ScrollArea className="flex-1">
      <div className="mx-auto max-w-3xl px-6 py-8" ref={scrollRef}>
        {isEmpty ? (
          <EmptyState />
        ) : (
          <div className="space-y-8">
            {messages.map((message) => {
              const text = getMessageText(message);
              if (message.role === "user") {
                return <UserMessage key={message.id} text={text} />;
              }
              return (
                <AssistantMessage
                  hasToolParts={getToolParts(message).length > 0}
                  key={message.id}
                  modelName={modelName}
                  onSpeak={onSpeak}
                  text={text}
                />
              );
            })}
          </div>
        )}
      </div>
    </ScrollArea>
  );
};
