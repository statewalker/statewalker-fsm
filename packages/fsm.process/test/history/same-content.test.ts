// Whether a working file holds the bytes a commit holds (statewalker/statewalker-fsm#489), and two
// opened files the same bytes: streamed, however each side is chunked.
import { describe, expect, it } from "vitest";
import { Sha256 } from "../../src/core/index.ts";
import { holdsContent } from "../../src/history/index.ts";
import { sameContent } from "../../src/history/same-content.ts";

const bytes = (text: string) => new TextEncoder().encode(text);

async function* chunks(...parts: string[]): AsyncGenerator<Uint8Array> {
  for (const part of parts) yield bytes(part);
}

/** A small file opened at a commit: its bytes in `parts`. */
const small = (...parts: string[]) => ({
  size: parts.join("").length,
  content: chunks(...parts),
});

/** An LFS file opened at a commit: its size and oid; its object is never to be read. */
function lfs(text: string) {
  async function* never(): AsyncGenerator<Uint8Array> {
    throw new Error("the LFS object is read");
  }
  return { size: text.length, sha256: new Sha256().update(bytes(text)).hex(), content: never() };
}

describe("holdsContent", () => {
  it("compares a small file's bytes, however either side is chunked", async () => {
    expect(await holdsContent(small("ab", "cd"), chunks("a", "", "bcd"))).toBe(true);
    expect(await holdsContent(small("abcd"), chunks("ab", "cd", ""))).toBe(true);
    expect(await holdsContent(small(""), chunks())).toBe(true);
    expect(await holdsContent(small("abcd"), chunks("abce"))).toBe(false);
    expect(await holdsContent(small("abcd"), chunks("abc"))).toBe(false);
    expect(await holdsContent(small("abc"), chunks("abc", "d"))).toBe(false);
  });

  it("compares an LFS file by its size and hash, never reading its object", async () => {
    expect(await holdsContent(lfs("large"), chunks("la", "rge"))).toBe(true);
    expect(await holdsContent(lfs("large"), chunks("largE"))).toBe(false);
    expect(await holdsContent(lfs("large"), chunks("large", "r"))).toBe(false);
    expect(await holdsContent(lfs("large"), chunks("larg"))).toBe(false);
  });
});

describe("sameContent", () => {
  it("compares sizes, then hashes when both are known, else the bytes", async () => {
    expect(await sameContent(small("ab", "c"), small("a", "bc"))).toBe(true);
    expect(await sameContent(small("abc"), small("abd"))).toBe(false);
    expect(await sameContent(small("abc"), small("ab"))).toBe(false);
    expect(await sameContent(lfs("abc"), lfs("abc"))).toBe(true);
    expect(await sameContent(lfs("abc"), lfs("abd"))).toBe(false);
    expect(await sameContent(undefined, small("a"))).toBe(false);
  });
});
