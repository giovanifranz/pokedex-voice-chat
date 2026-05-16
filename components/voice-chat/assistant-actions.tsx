import { Copy, Volume2 } from "lucide-react";

import { IconButton } from "./icon-button";

interface AssistantActionsProps {
  onSpeak: (text: string) => void;
  text: string;
}

export const AssistantActions = ({ onSpeak, text }: AssistantActionsProps) => {
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
  };
  const handleSpeak = () => {
    if (!text) {
      return;
    }
    onSpeak(text);
  };
  return (
    <div className="flex items-center gap-0.5 text-muted-foreground -ml-1.5">
      <IconButton ariaLabel="Copiar" onClick={handleCopy} small>
        <Copy size={14} />
      </IconButton>
      <IconButton ariaLabel="Ouvir" onClick={handleSpeak} small>
        <Volume2 size={14} />
      </IconButton>
    </div>
  );
};
