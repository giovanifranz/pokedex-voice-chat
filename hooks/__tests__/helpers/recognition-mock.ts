import { vi } from "vitest";

interface ResultEntry {
  isFinal: boolean;
  transcript: string;
}

const recognitionInstances: MockSpeechRecognition[] = [];

export class MockSpeechRecognition extends EventTarget {
  continuous = false;
  interimResults = false;
  lang = "";
  maxAlternatives = 0;
  start = vi.fn<() => void>();
  stop = vi.fn<() => void>();
  abort = vi.fn<() => void>();

  constructor() {
    super();
    recognitionInstances.push(this);
  }

  fireResult(opts: { resultIndex?: number; results: ResultEntry[] }) {
    const results = opts.results.map((r) => {
      const alt = { confidence: 1, transcript: r.transcript };
      return Object.assign([alt], {
        isFinal: r.isFinal,
        item: () => alt,
        length: 1,
      });
    });
    const list = Object.assign(results, {
      item: (i: number) => results[i],
      length: results.length,
    });
    const event = new Event("result");
    Object.defineProperty(event, "resultIndex", {
      value: opts.resultIndex ?? 0,
    });
    Object.defineProperty(event, "results", { value: list });
    this.dispatchEvent(event);
  }

  fireError(code: string, message = "") {
    const event = new Event("error");
    Object.defineProperty(event, "error", { value: code });
    Object.defineProperty(event, "message", { value: message });
    this.dispatchEvent(event);
  }

  fireEnd() {
    this.dispatchEvent(new Event("end"));
  }
}

export interface RecognitionMockContext {
  instances: MockSpeechRecognition[];
}

export const installSpeechRecognitionMock = (
  target: "standard" | "webkit" = "standard"
): RecognitionMockContext => {
  recognitionInstances.length = 0;
  const win = window as unknown as Record<string, unknown>;
  if (target === "webkit") {
    win.webkitSpeechRecognition = MockSpeechRecognition;
  } else {
    win.SpeechRecognition = MockSpeechRecognition;
  }
  return { instances: recognitionInstances };
};

export const uninstallSpeechRecognitionMock = () => {
  Reflect.deleteProperty(window, "SpeechRecognition");
  Reflect.deleteProperty(window, "webkitSpeechRecognition");
  recognitionInstances.length = 0;
};
