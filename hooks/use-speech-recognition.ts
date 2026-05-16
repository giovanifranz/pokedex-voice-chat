"use client";
import { useEffect, useRef, useState } from "react";

type Status = "idle" | "listening";

export type SpeechRecognitionError =
  | "audio_capture"
  | "language_not_supported"
  | "network"
  | "no_speech"
  | "permission_denied"
  | "unknown";

export interface UseSpeechRecognitionOptions {
  lang?: string;
  onFinal?: (text: string) => void;
}

export interface UseSpeechRecognitionResult {
  clearError: () => void;
  error: SpeechRecognitionError | null;
  interimTranscript: string;
  start: () => void;
  status: Status;
  stop: () => void;
  supported: boolean;
}

const getSpeechRecognition = (): SpeechRecognitionConstructor | null => {
  if (typeof window === "undefined") {
    return null;
  }
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
};

const mapError = (code: string): SpeechRecognitionError => {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed": {
      return "permission_denied";
    }
    case "no-speech": {
      return "no_speech";
    }
    case "audio-capture": {
      return "audio_capture";
    }
    case "network": {
      return "network";
    }
    case "language-not-supported": {
      return "language_not_supported";
    }
    default: {
      return "unknown";
    }
  }
};

export const useSpeechRecognition = ({
  lang = "pt-BR",
  onFinal,
}: UseSpeechRecognitionOptions = {}): UseSpeechRecognitionResult => {
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<SpeechRecognitionError | null>(null);
  const ref = useRef<SpeechRecognition | null>(null);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => {
    const SR = getSpeechRecognition();
    if (!SR) {
      setSupported(false);
      return;
    }
    setSupported(true);
    const recognition = new SR();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    const handleResult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0].transcript;
        if (result.isFinal) {
          final += text;
        } else {
          interim += text;
        }
      }
      setInterimTranscript(interim);
      const trimmed = final.trim();
      if (trimmed) {
        onFinalRef.current?.(trimmed);
      }
    };

    const handleError = (event: SpeechRecognitionErrorEvent) => {
      console.error("[SpeechRecognition] error:", event.error, event.message);
      setError(mapError(event.error));
      setStatus("idle");
    };

    const handleEnd = () => {
      setStatus("idle");
      setInterimTranscript("");
    };

    recognition.addEventListener("result", handleResult);
    recognition.addEventListener("error", handleError);
    recognition.addEventListener("end", handleEnd);
    ref.current = recognition;

    return () => {
      recognition.removeEventListener("result", handleResult);
      recognition.removeEventListener("error", handleError);
      recognition.removeEventListener("end", handleEnd);
      try {
        recognition.abort();
      } catch {
        // ignore
      }
      ref.current = null;
    };
  }, [lang]);

  const start = () => {
    if (!ref.current) {
      console.warn(
        "[SpeechRecognition] start() called but recognition is null"
      );
      return;
    }
    setError(null);
    setInterimTranscript("");
    try {
      ref.current.start();
      setStatus("listening");
    } catch (startError) {
      console.error("[SpeechRecognition] start() threw:", startError);
    }
  };

  const stop = () => {
    ref.current?.stop();
  };

  const clearError = () => setError(null);

  return {
    clearError,
    error,
    interimTranscript,
    start,
    status,
    stop,
    supported,
  };
};
