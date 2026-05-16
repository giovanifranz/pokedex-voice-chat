import { ArrowUp, Mic, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useChatComposer } from "@/hooks/use-chat-composer";
import { cn } from "@/lib/utils";

import { ErrorBanner } from "./error-banner";
import { ERROR_MESSAGES, chatErrorMessage } from "./errors";
import { IconButton } from "./icon-button";
import { StatusLine } from "./status-line";

interface ChatComposerProps {
  chatError: Error | null | undefined;
  isBusy: boolean;
  onSubmit: (text: string) => void;
  speaking: boolean;
}

export const ChatComposer = ({
  chatError,
  isBusy,
  onSubmit,
  speaking,
}: ChatComposerProps) => {
  const {
    displayValue,
    formRef,
    handleKeyDown,
    handleMicClick,
    handleSubmit,
    input,
    isListening,
    recognition,
    setInput,
  } = useChatComposer({ disabled: isBusy, onSubmit });

  return (
    <footer className="border-t bg-background px-6 py-4">
      <div className="mx-auto max-w-3xl space-y-2">
        {chatError && <ErrorBanner message={chatErrorMessage(chatError)} />}
        {recognition.error && (
          <ErrorBanner
            message={
              ERROR_MESSAGES[recognition.error] ?? ERROR_MESSAGES.unknown
            }
          />
        )}
        {!recognition.supported && (
          <ErrorBanner message="Reconhecimento de voz não suportado neste navegador. Use Chrome ou Safari." />
        )}

        <form action={handleSubmit} ref={formRef}>
          <div
            className={cn(
              "flex flex-col rounded-3xl border bg-input/30 focus-within:border-ring transition-colors",
              isListening && "border-emerald-500/60 bg-emerald-500/5"
            )}
          >
            <Textarea
              className="min-h-11 resize-none border-0 bg-transparent px-5 pt-3 pb-1 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
              disabled={isBusy}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enviar uma Mensagem"
              rows={1}
              value={displayValue}
            />
            <div className="flex items-center justify-end gap-1.5 px-2 pb-2">
              <IconButton
                active={isListening}
                ariaLabel={isListening ? "Parar gravação" : "Gravar voz"}
                disabled={!recognition.supported || isBusy}
                onClick={handleMicClick}
              >
                {isListening ? (
                  <Square fill="currentColor" size={18} />
                ) : (
                  <Mic size={18} />
                )}
              </IconButton>
              <Button
                aria-label="Enviar"
                className="size-9 rounded-full"
                disabled={!input.trim() || isBusy}
                size="icon"
                type="submit"
              >
                <ArrowUp size={18} strokeWidth={2.5} />
              </Button>
            </div>
          </div>
        </form>

        <StatusLine
          isBusy={isBusy}
          listening={isListening}
          speaking={speaking}
        />
      </div>
    </footer>
  );
};
