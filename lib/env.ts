import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const TRAILING_SLASH_RE = /\/$/u;

export const env = createEnv({
  emptyStringAsUndefined: true,
  runtimeEnv: {
    OLLAMA_BASE_URL: process.env.OLLAMA_BASE_URL,
    OLLAMA_MODEL: process.env.OLLAMA_MODEL,
  },
  server: {
    OLLAMA_BASE_URL: z
      .url()
      .default("http://192.168.3.67:11434")
      .transform((url) => url.replace(TRAILING_SLASH_RE, "")),
    OLLAMA_MODEL: z.string().min(1).default("llama3.1:8b"),
  },
});
