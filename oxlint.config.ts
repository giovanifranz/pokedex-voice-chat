import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import next from "ultracite/oxlint/next";
import vitest from "ultracite/oxlint/vitest";

export default defineConfig({
  extends: [core, next, vitest],
});
