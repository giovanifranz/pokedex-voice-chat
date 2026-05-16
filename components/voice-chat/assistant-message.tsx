import { Sparkle } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";

import { AssistantActions } from "./assistant-actions";

interface AssistantMessageProps {
  hasToolParts: boolean;
  modelName: string;
  onSpeak: (text: string) => void;
  text: string;
}

export const AssistantMessage = ({
  hasToolParts,
  modelName,
  onSpeak,
  text,
}: AssistantMessageProps) => (
  <div className="flex gap-4">
    <Avatar className="size-7 shrink-0 mt-0.5">
      <AvatarFallback className="bg-transparent border text-[10px]">
        <Sparkle className="size-4" />
      </AvatarFallback>
    </Avatar>
    <div className="flex-1 space-y-2 min-w-0">
      <div className="text-sm font-semibold">{modelName}</div>
      {hasToolParts && (
        <div className="text-xs text-muted-foreground italic">
          Consultando Pokédex...
        </div>
      )}
      <div className="text-sm leading-relaxed whitespace-pre-wrap">{text}</div>
      <AssistantActions onSpeak={onSpeak} text={text} />
    </div>
  </div>
);
