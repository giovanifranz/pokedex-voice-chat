import { vi } from "vitest";

export class MockUtterance {
  text: string;
  lang = "";
  voice: SpeechSynthesisVoice | null = null;
  rate = 1;
  pitch = 1;
  private readonly listeners = new Map<string, Set<(e: Event) => void>>();

  constructor(text: string) {
    this.text = text;
  }

  addEventListener(type: string, fn: (e: Event) => void) {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(fn);
  }

  removeEventListener(type: string, fn: (e: Event) => void) {
    this.listeners.get(type)?.delete(fn);
  }

  fire(type: "start" | "end" | "error") {
    const set = this.listeners.get(type);
    if (!set) {
      return;
    }
    for (const fn of set) {
      fn(new Event(type));
    }
  }
}

export interface SynthesisMockContext {
  cancel: ReturnType<typeof vi.fn<() => void>>;
  getVoices: ReturnType<typeof vi.fn<() => SpeechSynthesisVoice[]>>;
  setVoices: (voices: Partial<SpeechSynthesisVoice>[]) => void;
  speak: ReturnType<typeof vi.fn<(u: MockUtterance) => void>>;
  synth: EventTarget;
  utterances: MockUtterance[];
}

export const installSpeechSynthesisMock = (
  initialVoices: Partial<SpeechSynthesisVoice>[] = []
): SynthesisMockContext => {
  let currentVoices = initialVoices;
  const utterances: MockUtterance[] = [];
  const speak = vi.fn<(u: MockUtterance) => void>((u) => {
    utterances.push(u);
  });
  const cancel = vi.fn<() => void>();
  const getVoices = vi.fn<() => SpeechSynthesisVoice[]>(
    () => currentVoices as SpeechSynthesisVoice[]
  );
  const synth = new EventTarget();
  Object.assign(synth, { cancel, getVoices, speak });
  const win = window as unknown as Record<string, unknown>;
  win.speechSynthesis = synth;
  (globalThis as unknown as Record<string, unknown>).SpeechSynthesisUtterance =
    MockUtterance;
  const setVoices = (voices: Partial<SpeechSynthesisVoice>[]) => {
    currentVoices = voices;
  };
  return { cancel, getVoices, setVoices, speak, synth, utterances };
};

export const uninstallSpeechSynthesisMock = () => {
  Reflect.deleteProperty(window, "speechSynthesis");
  Reflect.deleteProperty(globalThis, "SpeechSynthesisUtterance");
};
