// The durable-object entry imports nothing from Cloudflare: the runtime's objects are passed in.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dir = new URL("../../src/durable-object/", import.meta.url);

describe("durable-object entry", () => {
  it("imports nothing from Cloudflare", () => {
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const text = readFileSync(new URL(file, dir), "utf8");
      const imports = [...text.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map(
        (m) => m[1],
      );
      const cloudflare = imports.filter(
        (s) => s.startsWith("cloudflare:") || s.startsWith("@cloudflare/") || s === "wrangler",
      );
      expect(cloudflare, file).toEqual([]);
    }
  });
});
