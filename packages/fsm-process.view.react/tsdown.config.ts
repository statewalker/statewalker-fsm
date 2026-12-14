import { defineConfig } from "tsdown";

export default defineConfig({
  clean: true,
  // No declarations until the release (statewalker-root#669): the tsconfig `paths` into other
  // packages' sources would emit declarations beside them.
  dts: false,
  entry: { index: "src/index.ts", "views/index": "src/view-renderer/index.ts" },
  format: ["esm"],
  outExtensions: () => ({ js: ".js", dts: ".d.ts" }),
  sourcemap: true,
  treeshake: true,
});
