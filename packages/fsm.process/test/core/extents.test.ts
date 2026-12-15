import { describe, expect, it } from "vitest";
import { textPieces, utf8Extents, utf8Length, utf8Lines } from "../../src/core/index.ts";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const joined = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
async function* stream(bytes: Uint8Array, size: number) {
  for (let i = 0; i < bytes.length; i += size) yield bytes.subarray(i, i + size);
}
const collect = async (lines: AsyncIterable<string>) => {
  const out: string[] = [];
  for await (const line of lines) out.push(line);
  return out;
};

// ASCII, two- and three-byte characters, and a surrogate pair (four bytes).
const TEXT = "ab é € 😀 z".repeat(7);

describe("extents", () => {
  it("encodes text in extents of at most the extent's bytes, never cutting a character", () => {
    for (const extent of [4, 5, 7, 16]) {
      const parts = [...utf8Extents(TEXT, extent)];
      expect(parts.every((p) => p.length <= extent && p.length > 0)).toBe(true);
      expect(joined(parts)).toEqual(encoder.encode(TEXT));
      // Each piece decodes alone: no character is cut.
      expect(parts.map((p) => decoder.decode(p)).join("")).toBe(TEXT);
    }
    expect([...utf8Extents("")]).toEqual([]);
  });

  it("cuts text in pieces that keep surrogate pairs whole", () => {
    for (const units of [2, 3, 5]) {
      const pieces = [...textPieces(TEXT, units)];
      expect(pieces.join("")).toBe(TEXT);
      expect(pieces.every((p) => p.length <= units && encoder.encode(p).length > 0)).toBe(true);
      expect(pieces.every((p) => !/[\ud800-\udbff]$/.test(p))).toBe(true);
    }
  });

  it("counts UTF-8 bytes as the encoder does", () => {
    for (const text of [TEXT, "", "\ud800 lone", "end \ud83d"]) {
      expect(utf8Length(text)).toBe(encoder.encode(text).length);
    }
  });

  it("reads lines across extents, leaving out a torn last line", async () => {
    const bytes = encoder.encode(`${TEXT}\n\n€ 😀\nlast, torn`);
    for (const size of [1, 3, 64]) {
      expect(await collect(utf8Lines(stream(bytes, size)))).toEqual([TEXT, "", "€ 😀"]);
    }
  });
});
