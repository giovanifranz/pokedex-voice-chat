import type { UIMessage } from "ai";

type TextPart = Extract<UIMessage["parts"][number], { type: "text" }>;

export const getMessageText = (message: UIMessage): string =>
  message.parts
    .filter((p): p is TextPart => p.type === "text")
    .map((p) => p.text)
    .join("");

export const getToolParts = (message: UIMessage) =>
  message.parts.filter((p) => p.type.startsWith("tool-"));
