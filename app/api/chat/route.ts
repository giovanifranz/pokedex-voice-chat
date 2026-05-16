import type { UIMessage } from "ai";
import { convertToModelMessages, stepCountIs, streamText } from "ai";

import { model, SYSTEM_PROMPT } from "@/lib/ai";
import { tools } from "@/lib/tools";

export const maxDuration = 60;
export const runtime = "nodejs";

const MODEL_MISSING_RE = /model.+not found|model '.+' not found/iu;
const CONNECT_ERROR_RE = /fetch failed|ECONNREFUSED|ENOTFOUND/iu;

export const POST = async (req: Request) => {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    messages: await convertToModelMessages(messages),
    model,
    stopWhen: stepCountIs(3),
    system: SYSTEM_PROMPT,
    temperature: 0.2,
    tools,
  });

  return result.toUIMessageStreamResponse({
    onError: (error) => {
      const message = error instanceof Error ? error.message : String(error);
      if (MODEL_MISSING_RE.test(message)) {
        return "model_missing";
      }
      if (CONNECT_ERROR_RE.test(message)) {
        return "ollama_offline";
      }
      return message;
    },
  });
};
