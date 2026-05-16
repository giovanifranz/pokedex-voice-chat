"use client";
import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { useSpeechRecognition } from "@/hooks/use-speech-recognition";

interface UseChatComposerOptions {
  disabled: boolean;
  onSubmit: (text: string) => void;
}

export const useChatComposer = ({
  disabled,
  onSubmit,
}: UseChatComposerOptions) => {
  const [input, setInput] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const recognition = useSpeechRecognition({
    lang: "pt-BR",
    onFinal: (text) =>
      setInput((prev) => (prev ? `${prev.trim()} ${text}` : text)),
  });

  const isListening = recognition.status === "listening";

  const displayValue =
    isListening && recognition.interimTranscript
      ? `${input ? `${input} ` : ""}${recognition.interimTranscript}`
      : input;

  const handleSubmit = () => {
    const text = input.trim();
    if (!text || disabled) {
      return;
    }
    onSubmit(text);
    setInput("");
    recognition.clearError();
  };

  const handleMicClick = () => {
    if (isListening) {
      recognition.stop();
    } else {
      recognition.start();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  return {
    displayValue,
    formRef,
    handleKeyDown,
    handleMicClick,
    handleSubmit,
    input,
    isListening,
    recognition,
    setInput,
  };
};
