import { describe, expect, it, vi } from "vitest";
import { bufferedSource } from "../src/buffered-source.ts";
import { decodeLibrary, encodeLibrary, fetchLibrary } from "../src/library-file.ts";

describe("bufferedSource", () => {
  it("gives a listener added later every message that came before, then the new ones", () => {
    const target = new EventTarget();
    const source = bufferedSource(target as never);
    const send = (data: string) => target.dispatchEvent(new MessageEvent("message", { data }));
    send("a");
    const got: string[] = [];
    const listener = (e: MessageEvent) => got.push(e.data);
    source.addEventListener("message", listener);
    send("b");
    source.removeEventListener("message", listener);
    send("c");
    expect(got).toEqual(["a", "b"]);
  });
});

describe("the library file", () => {
  it("reads back what it wrote, and refuses anything else", () => {
    const bundles = [{ manifest: { name: "X" } }] as never;
    expect(decodeLibrary(encodeLibrary(bundles))).toEqual(bundles);
    expect(() => decodeLibrary("[]")).toThrow(/format 1/);
  });

  it("is fetched from beside the page", async () => {
    const bundles = [{ manifest: { name: "X" } }] as never;
    const fetch = vi.fn(async (_url: URL) => new Response(encodeLibrary(bundles)));
    vi.stubGlobal("fetch", fetch);
    try {
      expect(await fetchLibrary("https://app.test/explorer/engine.worker.js")).toEqual(bundles);
      expect(String(fetch.mock.calls[0][0])).toBe("https://app.test/explorer/library.json");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
