// The durable-object entry imports nothing from Cloudflare: the runtime's objects are passed in.
// Read from esbuild's import graph of the entry, so code the entry only carries as text (the
// shim of the Worker Loader, which runs in the loaded worker) is not an import of the entry.
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";

const entry = fileURLToPath(new URL("../../src/durable-object/index.ts", import.meta.url));

describe("durable-object entry", () => {
  it("imports nothing from Cloudflare", async () => {
    const result = await build({
      entryPoints: [entry],
      bundle: true,
      write: false,
      metafile: true,
      format: "esm",
      platform: "neutral",
      packages: "external",
      logLevel: "silent",
    });
    const imports = Object.values(result.metafile.inputs).flatMap((input) =>
      input.imports.map((i) => i.path),
    );
    expect(imports.length).toBeGreaterThan(0);
    const cloudflare = imports.filter(
      (s) => s.startsWith("cloudflare:") || s.startsWith("@cloudflare/"),
    );
    expect(cloudflare).toEqual([]);
  });
});
