"use client";
import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef } from "react";

import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { getMessageText } from "@/lib/messages";

const SENTENCE_BOUNDARY = /([.!?…]["')\]]?\s+)/u;

interface UseVoiceChatOptions {
  autoSpeak?: boolean;
}

export const useVoiceChat = ({
  autoSpeak = true,
}: UseVoiceChatOptions = {}) => {
  const synthesis = useSpeechSynthesis();
  const chat = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const lastSpokenIndexRef = useRef<Record<string, number>>({});

  const speakSentencesFrom = (message: UIMessage, force = false) => {
    const text = getMessageText(message);
    const start = lastSpokenIndexRef.current[message.id] ?? 0;
    let remaining = text.slice(start);
    if (!remaining) {
      return;
    }

    let consumed = 0;
    while (remaining.length > 0) {
      const match = remaining.match(SENTENCE_BOUNDARY);
      if (match && match.index !== undefined) {
        const end = match.index + match[0].length;
        const sentence = remaining.slice(0, end).trim();
        if (sentence) {
          synthesis.speak(sentence);
        }
        consumed += end;
        remaining = remaining.slice(end);
      } else {
        break;
      }
    }

    if (force && remaining.trim()) {
      synthesis.speak(remaining.trim());
      consumed += remaining.length;
    }

    lastSpokenIndexRef.current[message.id] = start + consumed;
  };

  useEffect(() => {
    if (!(autoSpeak && synthesis.supported)) {
      return;
    }
    const last = chat.messages.at(-1);
    if (!last || last.role !== "assistant") {
      return;
    }

    const force = chat.status === "ready";
    speakSentencesFrom(last, force);
  }, [
    autoSpeak,
    synthesis.supported,
    chat.messages,
    chat.status,
    speakSentencesFrom,
  ]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    synthesis.cancel();
    chat.sendMessage({ text: trimmed });
  };

  const speak = (text: string) => {
    synthesis.cancel();
    synthesis.speak(text);
  };

  const cancelSpeech = () => synthesis.cancel();

  return {
    cancelSpeech,
    error: chat.error,
    messages: chat.messages,
    send,
    speak,
    speaking: synthesis.speaking,
    speechSupported: synthesis.supported,
    status: chat.status,
    stop: chat.stop,
  };
};
