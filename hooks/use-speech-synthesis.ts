"use client";
import { useEffect, useRef, useState } from "react";

export interface UseSpeechSynthesisResult {
  cancel: () => void;
  speak: (text: string) => void;
  speaking: boolean;
  supported: boolean;
  voice: SpeechSynthesisVoice | null;
}

const pickVoice = (
  voices: SpeechSynthesisVoice[],
  lang: string
): SpeechSynthesisVoice | null =>
  voices.find((v) => v.lang === lang) ??
  voices.find((v) => v.lang.startsWith(lang.split("-")[0])) ??
  voices[0] ??
  null;

export const useSpeechSynthesis = (
  lang = "pt-BR"
): UseSpeechSynthesisResult => {
  const supported =
    typeof window !== "undefined" && "speechSynthesis" in window;
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const queueRef = useRef(0);

  useEffect(() => {
    if (!supported) {
      return;
    }
    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const voices = synth.getVoices();
      if (voices.length > 0) {
        setVoice(pickVoice(voices, lang));
      }
    };

    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);
    return () => synth.removeEventListener("voiceschanged", loadVoices);
  }, [supported, lang]);

  const speak = (text: string) => {
    if (!supported) {
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = lang;
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = 1;
    utterance.pitch = 1;
    const handleStart = () => {
      queueRef.current += 1;
      setSpeaking(true);
    };
    const handleEnd = () => {
      queueRef.current -= 1;
      if (queueRef.current <= 0) {
        queueRef.current = 0;
        setSpeaking(false);
      }
    };
    utterance.addEventListener("start", handleStart);
    utterance.addEventListener("end", handleEnd);
    utterance.addEventListener("error", handleEnd);
    window.speechSynthesis.speak(utterance);
  };

  const cancel = () => {
    if (!supported) {
      return;
    }
    window.speechSynthesis.cancel();
    queueRef.current = 0;
    setSpeaking(false);
  };

  return { cancel, speak, speaking, supported, voice };
};
