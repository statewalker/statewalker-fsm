import { defineConfig } from "tsdown";

export default defineConfig({
  clean: true,
  dts: true,
  entry: {
    index: "src/index.ts",
    triggers: "src/triggers.ts",
    "views/index": "src/view-objects/index.ts",
    "node/index": "src/node/index.ts",
    "node/bin": "src/node/bin.ts",
    "durable-object/index": "src/durable-object/index.ts",
    "conformance/index": "src/conformance/index.ts",
  },
  format: ["esm"],
  // Emit `.js`/`.d.ts` (not `.mjs`/`.d.mts`) to match `package.json` exports.
  outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
  sourcemap: true,
  treeshake: true,
});
