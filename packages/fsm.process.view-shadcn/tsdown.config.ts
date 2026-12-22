import { defineConfig } from "tsdown";

export default defineConfig({
  // The declarations come from src alone: a test's import of another package's sources (the
  // e2e test's fsm.process/examples/docsite-run.ts) would otherwise have them written beside
  // that package's sources.
  tsconfig: "tsconfig.build.json",
  clean: true,
  dts: true,
  entry: {
    index: "src/index.ts",
    "ui/index": "src/ui/index.ts",
  },
  format: ["esm"],
  outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
  sourcemap: true,
  treeshake: true,
});
