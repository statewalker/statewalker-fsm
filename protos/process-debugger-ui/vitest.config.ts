import { defineConfig } from "vitest/config";

const src = new URL("./src/", import.meta.url).pathname;
/** The sibling prototype whose process packages and engine variant F executes. */
const a2ui = new URL("../process-explorer-a2ui/", import.meta.url).pathname;

export default defineConfig({
  plugins: [
    {
      // `@/…` means the importing project's src/: this one's, or process-explorer-a2ui's for its files
      name: "at-alias",
      enforce: "pre",
      resolveId(source, importer) {
        if (!source.startsWith("@/")) return null;
        return this.resolve(
          (importer?.startsWith(a2ui) ? `${a2ui}src/` : src) + source.slice(2),
          importer,
          { skipSelf: true },
        );
      },
    },
  ],
  test: { include: ["test/**/*.test.ts"] },
});
