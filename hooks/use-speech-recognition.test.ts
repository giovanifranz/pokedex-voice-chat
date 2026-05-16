import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MockInstance } from "vitest";

import { useSpeechRecognition } from "@/hooks/use-speech-recognition";

import {
  installSpeechRecognitionMock,
  uninstallSpeechRecognitionMock,
} from "./__tests__/helpers/recognition-mock";
import type { RecognitionMockContext } from "./__tests__/helpers/recognition-mock";

describe(useSpeechRecognition, () => {
  let ctx: RecognitionMockContext;
  let warnSpy: MockInstance;
  let errorSpy: MockInstance;

  beforeEach(() => {
    ctx = installSpeechRecognitionMock();
    warnSpy = vi.spyOn(console, "warn").mockReturnValue();
    errorSpy = vi.spyOn(console, "error").mockReturnValue();
  });

  afterEach(() => {
    uninstallSpeechRecognitionMock();
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  describe("environment detection", () => {
    it("reports supported=false when neither global exists", () => {
      uninstallSpeechRecognitionMock();
      const { result } = renderHook(() => useSpeechRecognition());
      expect(result.current.supported).toBeFalsy();
    });

    it("reports supported=true with window.SpeechRecognition", () => {
      const { result } = renderHook(() => useSpeechRecognition());
      expect(result.current.supported).toBeTruthy();
    });

    it("reports supported=true with only window.webkitSpeechRecognition", () => {
      uninstallSpeechRecognitionMock();
      ctx = installSpeechRecognitionMock("webkit");
      const { result } = renderHook(() => useSpeechRecognition());
      expect(result.current.supported).toBeTruthy();
    });
  });

  describe("lifecycle", () => {
    it("constructs with lang, interimResults=true, continuous=false, maxAlternatives=1", () => {
      renderHook(() => useSpeechRecognition({ lang: "en-US" }));
      const [inst] = ctx.instances;
      expect(inst.lang).toBe("en-US");
      expect(inst.interimResults).toBeTruthy();
      expect(inst.continuous).toBeFalsy();
      expect(inst.maxAlternatives).toBe(1);
    });

    it("instantiates a new recognizer when lang prop changes and aborts the previous", () => {
      const { rerender } = renderHook(
        ({ lang }: { lang: string }) => useSpeechRecognition({ lang }),
        { initialProps: { lang: "pt-BR" } }
      );
      expect(ctx.instances).toHaveLength(1);
      const [first] = ctx.instances;
      rerender({ lang: "en-US" });
      expect(first.abort).toHaveBeenCalledOnce();
      expect(ctx.instances).toHaveLength(2);
      expect(ctx.instances[1].lang).toBe("en-US");
    });

    it("calls abort() on the active instance on unmount", () => {
      const { unmount } = renderHook(() => useSpeechRecognition());
      const [inst] = ctx.instances;
      unmount();
      expect(inst.abort).toHaveBeenCalledOnce();
    });
  });

  describe("start()", () => {
    it("logs warning and no-ops when recognizer ref is null", () => {
      uninstallSpeechRecognitionMock();
      const { result } = renderHook(() => useSpeechRecognition());
      act(() => result.current.start());
      expect(warnSpy.mock.calls.length).toBeGreaterThan(0);
      expect(result.current.status).toBe("idle");
    });

    it("calls instance.start() and transitions status to listening", () => {
      const { result } = renderHook(() => useSpeechRecognition());
      act(() => result.current.start());
      const [inst] = ctx.instances;
      expect(inst.start).toHaveBeenCalledOnce();
      expect(result.current.status).toBe("listening");
    });

    it("clears prior error and interimTranscript before starting", () => {
      const { result } = renderHook(() => useSpeechRecognition());
      const [inst] = ctx.instances;
      act(() => inst.fireError("network"));
      act(() =>
        inst.fireResult({
          results: [{ isFinal: false, transcript: "hi" }],
        })
      );
      expect(result.current.error).toBe("network");
      expect(result.current.interimTranscript).toBe("hi");
      act(() => result.current.start());
      expect(result.current.error).toBeNull();
      expect(result.current.interimTranscript).toBe("");
    });

    it("swallows exceptions thrown by instance.start()", () => {
      const { result } = renderHook(() => useSpeechRecognition());
      const [inst] = ctx.instances;
      inst.start.mockImplementation(() => {
        throw new Error("boom");
      });
      act(() => result.current.start());
      expect(errorSpy.mock.calls.length).toBeGreaterThan(0);
      expect(result.current.status).toBe("idle");
    });
  });

  describe("stop()", () => {
    it("calls instance.stop()", () => {
      const { result } = renderHook(() => useSpeechRecognition());
      act(() => result.current.stop());
      const [inst] = ctx.instances;
      expect(inst.stop).toHaveBeenCalledOnce();
    });
  });

  describe("result handling", () => {
    it("updates interimTranscript on non-final result", () => {
      const { result } = renderHook(() => useSpeechRecognition());
      const [inst] = ctx.instances;
      act(() =>
        inst.fireResult({
          results: [{ isFinal: false, transcript: "olá mundo" }],
        })
      );
      expect(result.current.interimTranscript).toBe("olá mundo");
    });

    it("invokes onFinal with trimmed text on final result", () => {
      const onFinal = vi.fn<(text: string) => void>();
      renderHook(() => useSpeechRecognition({ onFinal }));
      const [inst] = ctx.instances;
      act(() =>
        inst.fireResult({
          results: [{ isFinal: true, transcript: "  olá  " }],
        })
      );
      expect(onFinal).toHaveBeenCalledExactlyOnceWith("olá");
    });

    it("does not invoke onFinal when trimmed final text is empty", () => {
      const onFinal = vi.fn<(text: string) => void>();
      renderHook(() => useSpeechRecognition({ onFinal }));
      const [inst] = ctx.instances;
      act(() =>
        inst.fireResult({
          results: [{ isFinal: true, transcript: "   " }],
        })
      );
      expect(onFinal).not.toHaveBeenCalled();
    });

    it("uses the latest onFinal ref after prop change", () => {
      const first = vi.fn<(text: string) => void>();
      const second = vi.fn<(text: string) => void>();
      const { rerender } = renderHook(
        ({ cb }: { cb: (t: string) => void }) =>
          useSpeechRecognition({ onFinal: cb }),
        { initialProps: { cb: first } }
      );
      rerender({ cb: second });
      const [inst] = ctx.instances;
      act(() =>
        inst.fireResult({
          results: [{ isFinal: true, transcript: "ping" }],
        })
      );
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledExactlyOnceWith("ping");
    });

    it("concatenates results from resultIndex onward", () => {
      const onFinal = vi.fn<(text: string) => void>();
      renderHook(() => useSpeechRecognition({ onFinal }));
      const [inst] = ctx.instances;
      act(() =>
        inst.fireResult({
          resultIndex: 0,
          results: [
            { isFinal: true, transcript: "olá " },
            { isFinal: true, transcript: "mundo" },
          ],
        })
      );
      expect(onFinal).toHaveBeenCalledExactlyOnceWith("olá mundo");
    });
  });

  describe("error mapping", () => {
    it.each<[string, string]>([
      ["not-allowed", "permission_denied"],
      ["service-not-allowed", "permission_denied"],
      ["no-speech", "no_speech"],
      ["audio-capture", "audio_capture"],
      ["network", "network"],
      ["language-not-supported", "language_not_supported"],
      ["aborted", "unknown"],
      ["bad-grammar", "unknown"],
      ["totally-fake-code", "unknown"],
    ])(
      "maps native code %s to enum %s and sets status=idle",
      (code, enumVal) => {
        const { result } = renderHook(() => useSpeechRecognition());
        act(() => result.current.start());
        const [inst] = ctx.instances;
        act(() => inst.fireError(code));
        expect(result.current.error).toBe(enumVal);
        expect(result.current.status).toBe("idle");
      }
    );
  });

  describe("clearError()", () => {
    it("resets error to null", () => {
      const { result } = renderHook(() => useSpeechRecognition());
      const [inst] = ctx.instances;
      act(() => inst.fireError("network"));
      expect(result.current.error).toBe("network");
      act(() => result.current.clearError());
      expect(result.current.error).toBeNull();
    });
  });

  describe("end event", () => {
    it("transitions status to idle and clears interimTranscript", () => {
      const { result } = renderHook(() => useSpeechRecognition());
      act(() => result.current.start());
      const [inst] = ctx.instances;
      act(() =>
        inst.fireResult({
          results: [{ isFinal: false, transcript: "hi" }],
        })
      );
      expect(result.current.status).toBe("listening");
      expect(result.current.interimTranscript).toBe("hi");
      act(() => inst.fireEnd());
      expect(result.current.status).toBe("idle");
      expect(result.current.interimTranscript).toBe("");
    });
  });
});
