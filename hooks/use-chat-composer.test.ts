import { act, renderHook } from "@testing-library/react";
import type { KeyboardEvent } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { UseSpeechRecognitionResult } from "./use-speech-recognition";

type Voidfn = () => void;
type SubmitFn = (text: string) => void;

const clearError = vi.fn<Voidfn>();
const start = vi.fn<Voidfn>();
const stop = vi.fn<Voidfn>();

const mockState = {
  error: null as UseSpeechRecognitionResult["error"],
  interimTranscript: "",
  status: "idle" as UseSpeechRecognitionResult["status"],
  supported: true,
};

let onFinalCb: ((text: string) => void) | undefined;

vi.mock(import("./use-speech-recognition"), () => ({
  useSpeechRecognition: (opts: { onFinal?: (text: string) => void } = {}) => {
    onFinalCb = opts.onFinal;
    return {
      clearError,
      error: mockState.error,
      interimTranscript: mockState.interimTranscript,
      start,
      status: mockState.status,
      stop,
      supported: mockState.supported,
    } satisfies UseSpeechRecognitionResult;
  },
}));

const { useChatComposer } = await import("./use-chat-composer");

const buildKeyEvent = (overrides: Partial<KeyboardEvent>) =>
  ({
    key: overrides.key ?? "",
    preventDefault: vi.fn<Voidfn>(),
    shiftKey: overrides.shiftKey ?? false,
    ...overrides,
  }) as unknown as KeyboardEvent<HTMLTextAreaElement>;

describe("useChatComposer", () => {
  beforeEach(() => {
    mockState.error = null;
    mockState.interimTranscript = "";
    mockState.status = "idle";
    mockState.supported = true;
    onFinalCb = undefined;
  });

  it("starts with empty input", () => {
    const onSubmit = vi.fn<SubmitFn>();
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit })
    );
    expect(result.current.input).toBe("");
    expect(result.current.displayValue).toBe("");
    expect(result.current.isListening).toBeFalsy();
  });

  it("updates input via setInput", () => {
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit: vi.fn<SubmitFn>() })
    );
    act(() => result.current.setInput("pikachu"));
    expect(result.current.input).toBe("pikachu");
  });

  it("calls onSubmit with trimmed text and clears input", () => {
    const onSubmit = vi.fn<SubmitFn>();
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit })
    );
    act(() => result.current.setInput("  charizard  "));
    act(() => result.current.handleSubmit());

    expect(onSubmit).toHaveBeenCalledWith("charizard");
    expect(result.current.input).toBe("");
    expect(clearError).toHaveBeenCalledWith();
  });

  it("skips submit when disabled", () => {
    const onSubmit = vi.fn<SubmitFn>();
    const { result } = renderHook(() =>
      useChatComposer({ disabled: true, onSubmit })
    );
    act(() => result.current.setInput("blocked"));
    act(() => result.current.handleSubmit());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("skips submit on empty input", () => {
    const onSubmit = vi.fn<SubmitFn>();
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit })
    );
    act(() => result.current.setInput("   "));
    act(() => result.current.handleSubmit());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("Enter without shift triggers form requestSubmit and prevents default", () => {
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit: vi.fn<SubmitFn>() })
    );
    const requestSubmit = vi.fn<Voidfn>();
    Object.defineProperty(result.current.formRef, "current", {
      configurable: true,
      value: { requestSubmit } as unknown as HTMLFormElement,
      writable: true,
    });
    const event = buildKeyEvent({ key: "Enter" });
    act(() => result.current.handleKeyDown(event));
    expect(event.preventDefault).toHaveBeenCalledWith();
    expect(requestSubmit).toHaveBeenCalledWith();
  });

  it("Shift+Enter does not submit", () => {
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit: vi.fn<SubmitFn>() })
    );
    const requestSubmit = vi.fn<Voidfn>();
    Object.defineProperty(result.current.formRef, "current", {
      configurable: true,
      value: { requestSubmit } as unknown as HTMLFormElement,
      writable: true,
    });
    const event = buildKeyEvent({ key: "Enter", shiftKey: true });
    act(() => result.current.handleKeyDown(event));
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(requestSubmit).not.toHaveBeenCalled();
  });

  it("handleMicClick starts recognition when idle", () => {
    mockState.status = "idle";
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit: vi.fn<SubmitFn>() })
    );
    act(() => result.current.handleMicClick());
    expect(start).toHaveBeenCalledWith();
    expect(stop).not.toHaveBeenCalled();
  });

  it("handleMicClick stops recognition when listening", () => {
    mockState.status = "listening";
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit: vi.fn<SubmitFn>() })
    );
    act(() => result.current.handleMicClick());
    expect(stop).toHaveBeenCalledWith();
    expect(start).not.toHaveBeenCalled();
  });

  it("displayValue merges interim transcript while listening", () => {
    mockState.status = "listening";
    mockState.interimTranscript = "olá mundo";
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit: vi.fn<SubmitFn>() })
    );
    act(() => result.current.setInput("dito"));
    expect(result.current.displayValue).toBe("dito olá mundo");
  });

  it("displayValue ignores interim when not listening", () => {
    mockState.status = "idle";
    mockState.interimTranscript = "olá";
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit: vi.fn<SubmitFn>() })
    );
    act(() => result.current.setInput("texto"));
    expect(result.current.displayValue).toBe("texto");
  });

  it("onFinal callback from recognition appends to input", () => {
    const { result } = renderHook(() =>
      useChatComposer({ disabled: false, onSubmit: vi.fn<SubmitFn>() })
    );
    act(() => onFinalCb?.("pikachu"));
    expect(result.current.input).toBe("pikachu");

    act(() => onFinalCb?.("charizard"));
    expect(result.current.input).toBe("pikachu charizard");
  });
});
