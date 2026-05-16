import { useChat } from "@ai-sdk/react";
import { renderHook } from "@testing-library/react";
import type { UIMessage } from "ai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";

import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { useVoiceChat } from "@/hooks/use-voice-chat";

vi.mock(import("@ai-sdk/react"), () => ({
  useChat: vi.fn<typeof useChat>() as unknown as typeof useChat,
}));
vi.mock(import("@/hooks/use-speech-synthesis"), () => ({
  useSpeechSynthesis: vi.fn<
    typeof useSpeechSynthesis
  >() as unknown as typeof useSpeechSynthesis,
}));

const useChatMock = useChat as unknown as Mock;
const useSpeechSynthesisMock = useSpeechSynthesis as unknown as Mock;

interface ChatStub {
  error: Error | undefined;
  messages: UIMessage[];
  sendMessage: Mock;
  status: string;
  stop: Mock;
}

interface SynthStub {
  cancel: Mock;
  speak: Mock;
  speaking: boolean;
  supported: boolean;
  voice: null;
}

const makeChat = (overrides: Partial<ChatStub> = {}): ChatStub => ({
  error: undefined,
  messages: [],
  sendMessage: vi.fn<(...args: unknown[]) => unknown>(),
  status: "ready",
  stop: vi.fn<() => void>(),
  ...overrides,
});

const makeSynth = (overrides: Partial<SynthStub> = {}): SynthStub => ({
  cancel: vi.fn<() => void>(),
  speak: vi.fn<(text: string) => void>(),
  speaking: false,
  supported: true,
  voice: null,
  ...overrides,
});

const assistantMessage = (id: string, text: string): UIMessage =>
  ({
    id,
    parts: [{ text, type: "text" }],
    role: "assistant",
  }) as unknown as UIMessage;

const userMessage = (id: string, text: string): UIMessage =>
  ({
    id,
    parts: [{ text, type: "text" }],
    role: "user",
  }) as unknown as UIMessage;

describe(useVoiceChat, () => {
  beforeEach(() => {
    useChatMock.mockReset();
    useSpeechSynthesisMock.mockReset();
  });

  describe("send()", () => {
    it("no-op for empty input", () => {
      const chat = makeChat();
      const synth = makeSynth();
      useChatMock.mockReturnValue(chat);
      useSpeechSynthesisMock.mockReturnValue(synth);
      const { result } = renderHook(() => useVoiceChat());
      result.current.send("");
      expect(synth.cancel).not.toHaveBeenCalled();
      expect(chat.sendMessage).not.toHaveBeenCalled();
    });

    it("no-op for whitespace-only", () => {
      const chat = makeChat();
      const synth = makeSynth();
      useChatMock.mockReturnValue(chat);
      useSpeechSynthesisMock.mockReturnValue(synth);
      const { result } = renderHook(() => useVoiceChat());
      result.current.send("   ");
      expect(synth.cancel).not.toHaveBeenCalled();
      expect(chat.sendMessage).not.toHaveBeenCalled();
    });

    it("trimmed input calls synthesis.cancel then chat.sendMessage", () => {
      const chat = makeChat();
      const synth = makeSynth();
      useChatMock.mockReturnValue(chat);
      useSpeechSynthesisMock.mockReturnValue(synth);
      const { result } = renderHook(() => useVoiceChat());
      result.current.send("  olá  ");
      expect(synth.cancel).toHaveBeenCalledOnce();
      expect(chat.sendMessage).toHaveBeenCalledExactlyOnceWith({ text: "olá" });
    });
  });

  describe("auto-speak (autoSpeak=true, supported=true)", () => {
    it("does nothing with no messages", () => {
      const synth = makeSynth();
      useChatMock.mockReturnValue(
        makeChat({ messages: [], status: "streaming" })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      renderHook(() => useVoiceChat());
      expect(synth.speak).not.toHaveBeenCalled();
    });

    it("does nothing when last message is from user", () => {
      const synth = makeSynth();
      useChatMock.mockReturnValue(
        makeChat({
          messages: [userMessage("u1", "olá")],
          status: "streaming",
        })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      renderHook(() => useVoiceChat());
      expect(synth.speak).not.toHaveBeenCalled();
    });

    it("speaks completed sentence from assistant message", () => {
      const synth = makeSynth();
      useChatMock.mockReturnValue(
        makeChat({
          messages: [assistantMessage("a1", "Olá mundo. ")],
          status: "streaming",
        })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      renderHook(() => useVoiceChat());
      expect(synth.speak).toHaveBeenCalledExactlyOnceWith("Olá mundo.");
    });

    it("holds partial sentence until boundary arrives", () => {
      const synth = makeSynth();
      useChatMock.mockReturnValue(
        makeChat({
          messages: [assistantMessage("a1", "Olá mundo")],
          status: "streaming",
        })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      const { rerender } = renderHook(() => useVoiceChat());
      expect(synth.speak).not.toHaveBeenCalled();
      useChatMock.mockReturnValue(
        makeChat({
          messages: [assistantMessage("a1", "Olá mundo. Tudo bem? ")],
          status: "streaming",
        })
      );
      rerender();
      expect(synth.speak).toHaveBeenCalledWith("Olá mundo.");
      expect(synth.speak).toHaveBeenCalledWith("Tudo bem?");
    });

    it("does not re-speak content already spoken (lastSpokenIndex advances)", () => {
      const synth = makeSynth();
      useChatMock.mockReturnValue(
        makeChat({
          messages: [assistantMessage("a1", "Olá. ")],
          status: "streaming",
        })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      const { rerender } = renderHook(() => useVoiceChat());
      expect(synth.speak).toHaveBeenCalledOnce();
      useChatMock.mockReturnValue(
        makeChat({
          messages: [assistantMessage("a1", "Olá. Mundo. ")],
          status: "streaming",
        })
      );
      rerender();
      expect(synth.speak).toHaveBeenCalledTimes(2);
      expect(synth.speak).toHaveBeenLastCalledWith("Mundo.");
    });

    it("on status=ready force-speaks trailing partial sentence", () => {
      const synth = makeSynth();
      useChatMock.mockReturnValue(
        makeChat({
          messages: [assistantMessage("a1", "Olá mundo")],
          status: "ready",
        })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      renderHook(() => useVoiceChat());
      expect(synth.speak).toHaveBeenCalledExactlyOnceWith("Olá mundo");
    });

    it("concatenates only text parts (ignores other part types)", () => {
      const synth = makeSynth();
      const msg = {
        id: "a1",
        parts: [
          { text: "Olá ", type: "text" },
          { state: "input-available", type: "tool-pokemon" },
          { text: "mundo. ", type: "text" },
        ],
        role: "assistant",
      } as unknown as UIMessage;
      useChatMock.mockReturnValue(
        makeChat({ messages: [msg], status: "streaming" })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      renderHook(() => useVoiceChat());
      expect(synth.speak).toHaveBeenCalledExactlyOnceWith("Olá mundo.");
    });

    it("tracks lastSpokenIndex per message id", () => {
      const synth = makeSynth();
      useChatMock.mockReturnValue(
        makeChat({
          messages: [
            assistantMessage("a1", "Primeiro. "),
            assistantMessage("a2", "Segundo. "),
          ],
          status: "streaming",
        })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      renderHook(() => useVoiceChat());
      expect(synth.speak).toHaveBeenCalledExactlyOnceWith("Segundo.");
    });
  });

  describe("auto-speak disabled", () => {
    it("never speaks even with assistant message", () => {
      const synth = makeSynth();
      useChatMock.mockReturnValue(
        makeChat({
          messages: [assistantMessage("a1", "Olá. ")],
          status: "ready",
        })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      renderHook(() => useVoiceChat({ autoSpeak: false }));
      expect(synth.speak).not.toHaveBeenCalled();
    });
  });

  describe("speech support", () => {
    it("does not speak when synthesis.supported=false", () => {
      const synth = makeSynth({ supported: false });
      useChatMock.mockReturnValue(
        makeChat({
          messages: [assistantMessage("a1", "Olá. ")],
          status: "ready",
        })
      );
      useSpeechSynthesisMock.mockReturnValue(synth);
      renderHook(() => useVoiceChat());
      expect(synth.speak).not.toHaveBeenCalled();
    });

    it("speechSupported pass-through", () => {
      useChatMock.mockReturnValue(makeChat());
      useSpeechSynthesisMock.mockReturnValue(makeSynth({ supported: false }));
      const { result } = renderHook(() => useVoiceChat());
      expect(result.current.speechSupported).toBeFalsy();
    });
  });

  describe("cancelSpeech", () => {
    it("delegates to synthesis.cancel", () => {
      const synth = makeSynth();
      useChatMock.mockReturnValue(makeChat());
      useSpeechSynthesisMock.mockReturnValue(synth);
      const { result } = renderHook(() => useVoiceChat());
      result.current.cancelSpeech();
      expect(synth.cancel).toHaveBeenCalledOnce();
    });
  });

  describe("pass-through", () => {
    it("returns chat.error, chat.messages, chat.status, chat.stop as-is", () => {
      const err = new Error("boom");
      const stop = vi.fn<() => void>();
      const messages = [assistantMessage("a1", "Olá. ")];
      useChatMock.mockReturnValue(
        makeChat({ error: err, messages, status: "error", stop })
      );
      useSpeechSynthesisMock.mockReturnValue(
        makeSynth({ speaking: true, supported: false })
      );
      const { result } = renderHook(() => useVoiceChat());
      expect(result.current.error).toBe(err);
      expect(result.current.messages).toBe(messages);
      expect(result.current.status).toBe("error");
      expect(result.current.stop).toBe(stop);
      expect(result.current.speaking).toBeTruthy();
    });
  });
});
