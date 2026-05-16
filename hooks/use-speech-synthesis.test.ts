import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";

import {
  installSpeechSynthesisMock,
  uninstallSpeechSynthesisMock,
} from "./__tests__/helpers/synthesis-mock";
import type { SynthesisMockContext } from "./__tests__/helpers/synthesis-mock";

const v = (lang: string, name = lang): Partial<SpeechSynthesisVoice> => ({
  lang,
  name,
});

describe(useSpeechSynthesis, () => {
  let ctx: SynthesisMockContext;

  beforeEach(() => {
    uninstallSpeechSynthesisMock();
  });

  afterEach(() => {
    uninstallSpeechSynthesisMock();
  });

  describe("environment detection", () => {
    it("supported=false when window.speechSynthesis is absent", () => {
      const { result } = renderHook(() => useSpeechSynthesis());
      expect(result.current.supported).toBeFalsy();
    });

    it("supported=true when window.speechSynthesis is present", () => {
      ctx = installSpeechSynthesisMock();
      const { result } = renderHook(() => useSpeechSynthesis());
      expect(result.current.supported).toBeTruthy();
      expect(ctx.synth).toBeDefined();
    });
  });

  describe("voice loading", () => {
    it("loads voices synchronously on mount when getVoices() returns non-empty", () => {
      installSpeechSynthesisMock([v("pt-BR"), v("en-US")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      expect(result.current.voice?.lang).toBe("pt-BR");
    });

    it("reloads on voiceschanged dispatch", () => {
      ctx = installSpeechSynthesisMock([]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      expect(result.current.voice).toBeNull();
      ctx.setVoices([v("pt-BR")]);
      act(() => {
        ctx.synth.dispatchEvent(new Event("voiceschanged"));
      });
      expect(result.current.voice?.lang).toBe("pt-BR");
    });

    it("leaves voice null when getVoices() returns []", () => {
      installSpeechSynthesisMock([]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      expect(result.current.voice).toBeNull();
    });
  });

  describe("pickVoice priority", () => {
    it("picks exact lang match", () => {
      installSpeechSynthesisMock([v("en-US"), v("pt-BR"), v("pt-PT")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      expect(result.current.voice?.lang).toBe("pt-BR");
    });

    it("falls back to prefix match", () => {
      installSpeechSynthesisMock([v("en-US"), v("pt-PT")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      expect(result.current.voice?.lang).toBe("pt-PT");
    });

    it("falls back to voices[0] when no match", () => {
      installSpeechSynthesisMock([v("en-US"), v("ja-JP")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      expect(result.current.voice?.lang).toBe("en-US");
    });

    it("returns null when voices empty", () => {
      installSpeechSynthesisMock([]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      expect(result.current.voice).toBeNull();
    });
  });

  describe("speak()", () => {
    it("no-op when not supported", () => {
      const { result } = renderHook(() => useSpeechSynthesis());
      act(() => result.current.speak("hello"));
      expect(result.current.speaking).toBeFalsy();
    });

    it("no-op for empty string", () => {
      ctx = installSpeechSynthesisMock([v("pt-BR")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      act(() => result.current.speak(""));
      expect(ctx.speak).not.toHaveBeenCalled();
    });

    it("no-op for whitespace-only input", () => {
      ctx = installSpeechSynthesisMock([v("pt-BR")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      act(() => result.current.speak("   "));
      expect(ctx.speak).not.toHaveBeenCalled();
    });

    it("creates utterance with rate=1, pitch=1, lang, voice set when available", () => {
      ctx = installSpeechSynthesisMock([v("pt-BR")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      act(() => result.current.speak("olá"));
      const [utterance] = ctx.utterances;
      expect(utterance.text).toBe("olá");
      expect(utterance.lang).toBe("pt-BR");
      expect(utterance.rate).toBe(1);
      expect(utterance.pitch).toBe(1);
      expect(utterance.voice?.lang).toBe("pt-BR");
    });

    it("calls speechSynthesis.speak with the utterance", () => {
      ctx = installSpeechSynthesisMock([v("pt-BR")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      act(() => result.current.speak("olá"));
      const [utterance] = ctx.utterances;
      expect(ctx.speak).toHaveBeenCalledExactlyOnceWith(utterance);
    });

    it("sets speaking=true on start event and back to false on end", () => {
      ctx = installSpeechSynthesisMock([v("pt-BR")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      act(() => result.current.speak("olá"));
      const [utterance] = ctx.utterances;
      act(() => utterance.fire("start"));
      expect(result.current.speaking).toBeTruthy();
      act(() => utterance.fire("end"));
      expect(result.current.speaking).toBeFalsy();
    });

    it("treats utterance error as end (decrements queue)", () => {
      ctx = installSpeechSynthesisMock([v("pt-BR")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      act(() => result.current.speak("olá"));
      const [utterance] = ctx.utterances;
      act(() => utterance.fire("start"));
      act(() => utterance.fire("error"));
      expect(result.current.speaking).toBeFalsy();
    });
  });

  describe("queue counter", () => {
    it("keeps speaking=true across multiple in-flight utterances", () => {
      ctx = installSpeechSynthesisMock([v("pt-BR")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      act(() => result.current.speak("a"));
      act(() => result.current.speak("b"));
      const [first, second] = ctx.utterances;
      act(() => {
        first.fire("start");
        second.fire("start");
      });
      expect(result.current.speaking).toBeTruthy();
      act(() => first.fire("end"));
      expect(result.current.speaking).toBeTruthy();
      act(() => second.fire("end"));
      expect(result.current.speaking).toBeFalsy();
    });

    it("clamps the queue at zero on extra end events", () => {
      ctx = installSpeechSynthesisMock([v("pt-BR")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      act(() => result.current.speak("a"));
      const [first] = ctx.utterances;
      act(() => first.fire("start"));
      act(() => first.fire("end"));
      act(() => first.fire("end"));
      expect(result.current.speaking).toBeFalsy();
      act(() => result.current.speak("b"));
      const [, second] = ctx.utterances;
      act(() => second.fire("start"));
      expect(result.current.speaking).toBeTruthy();
    });
  });

  describe("cancel()", () => {
    it("no-op when not supported", () => {
      const { result } = renderHook(() => useSpeechSynthesis());
      act(() => result.current.cancel());
      expect(result.current.speaking).toBeFalsy();
    });

    it("calls speechSynthesis.cancel and resets queue + speaking", () => {
      ctx = installSpeechSynthesisMock([v("pt-BR")]);
      const { result } = renderHook(() => useSpeechSynthesis("pt-BR"));
      act(() => result.current.speak("a"));
      const [first] = ctx.utterances;
      act(() => first.fire("start"));
      expect(result.current.speaking).toBeTruthy();
      act(() => result.current.cancel());
      expect(ctx.cancel).toHaveBeenCalledOnce();
      expect(result.current.speaking).toBeFalsy();
    });
  });
});
