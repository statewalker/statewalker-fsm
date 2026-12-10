import { defineConfig } from "vitest/config";
import base from "../../vitest.workerd.config.ts";

export default defineConfig({
  resolve: base.resolve,
  test: { include: ["test/jobs/**/*.workerd.test.ts"], testTimeout: 60_000, hookTimeout: 60_000 },
});
