import type { UIMessage } from "ai";
import { describe, expect, it } from "vitest";

import { getMessageText, getToolParts } from "./messages";

const buildMessage = (parts: UIMessage["parts"]): UIMessage =>
  ({
    id: "m1",
    parts,
    role: "assistant",
  }) as UIMessage;

describe(getMessageText, () => {
  it("returns empty string when no text parts", () => {
    const msg = buildMessage([
      { state: "input-streaming", type: "tool-foo" } as never,
    ]);
    expect(getMessageText(msg)).toBe("");
  });

  it("joins multiple text parts in order", () => {
    const msg = buildMessage([
      { state: "done", text: "Hello ", type: "text" } as never,
      { state: "done", text: "world", type: "text" } as never,
    ]);
    expect(getMessageText(msg)).toBe("Hello world");
  });

  it("ignores non-text parts", () => {
    const msg = buildMessage([
      { state: "done", text: "A", type: "text" } as never,
      { state: "input-streaming", type: "tool-x" } as never,
      { state: "done", text: "B", type: "text" } as never,
    ]);
    expect(getMessageText(msg)).toBe("AB");
  });
});

describe(getToolParts, () => {
  it("returns only tool-* parts", () => {
    const msg = buildMessage([
      { state: "done", text: "hi", type: "text" } as never,
      { state: "input-streaming", type: "tool-pokeapi" } as never,
      { state: "output-available", type: "tool-other" } as never,
    ]);
    const tools = getToolParts(msg);
    expect(tools).toHaveLength(2);
    expect(tools.every((p) => p.type.startsWith("tool-"))).toBeTruthy();
  });

  it("returns empty array when no tool parts", () => {
    const msg = buildMessage([
      { state: "done", text: "hi", type: "text" } as never,
    ]);
    expect(getToolParts(msg)).toStrictEqual([]);
  });
});
