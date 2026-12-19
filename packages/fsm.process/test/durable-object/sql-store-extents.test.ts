// The SQL run store writes a chunk it is given in extents without copying it whole
// (statewalker-fsm#227): each extent it binds is a view of the caller's chunk or a buffer of at
// most one extent. Run on Node's SQLite through the store's SqlStorageLike port.
import { describe, expect, it } from "vitest";
import { sqlRunStore } from "../../src/durable-object/index.ts";
import { nodeSqlStorage } from "./node-sql-storage.ts";

const EXTENT = 64 * 1024;

async function readAll(content: AsyncIterable<Uint8Array>) {
  const parts: Uint8Array[] = [];
  for await (const part of content) parts.push(part.slice());
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

describe("the SQL run store's writes", () => {
  it("bind extents of the chunks given, copying at most one extent", async () => {
    const given = new Set<ArrayBufferLike>();
    const copies: number[] = [];
    const store = sqlRunStore(
      nodeSqlStorage({
        seen: (query, bindings) => {
          if (!query.startsWith("INSERT INTO fs_extents")) return;
          const data = bindings[2] as Uint8Array;
          if (!given.has(data.buffer)) copies.push(data.buffer.byteLength);
        },
      }),
      { extentSize: EXTENT },
    );
    const big = new Uint8Array(5 * EXTENT + 123).map((_, i) => i & 0xff);
    const odd = new Uint8Array(EXTENT + 7).map((_, i) => (i * 7) & 0xff);
    given.add(big.buffer);
    given.add(odd.buffer);
    // Unaligned chunks: an extent is carried over from one chunk into the next.
    await store.files.write("/f.bin", [big.subarray(0, 100), big.subarray(100), odd]);
    expect(copies.every((n) => n <= EXTENT)).toBe(true);
    const expected = new Uint8Array(big.length + odd.length);
    expected.set(big);
    expected.set(odd, big.length);
    expect(await readAll(store.files.read("/f.bin"))).toEqual(expected);
  });
});

// A ranged read keeps no extent alive beyond the bytes it asked for (statewalker-fsm#452): the
// pack window cache keeps 64 KiB reads of a pack, and a view of a 256 KiB extent kept four times
// the bytes the cache counted (its 32 MiB held 128 MiB of backing stores on workerd-runs).
describe("the SQL run store's reads", () => {
  it("hand out a part of an extent in a buffer of its own size", async () => {
    const store = sqlRunStore(nodeSqlStorage(), { extentSize: EXTENT });
    const bytes = new Uint8Array(4 * EXTENT).map((_, i) => (i * 13) & 0xff);
    await store.files.write("/p.pack", [bytes]);
    for (const [start, length] of [
      [100, 1000], // within one extent
      [EXTENT - 10, 20], // across two
      [EXTENT / 2, 2 * EXTENT], // a part, a whole extent, a part
    ]) {
      let held = 0;
      const read = store.files.read("/p.pack", { start, length });
      const got = await readAll(
        (async function* () {
          for await (const part of read) {
            held += part.buffer.byteLength;
            yield part;
          }
        })(),
      );
      expect(got).toEqual(bytes.subarray(start, start + length));
      expect(held).toBe(length);
    }
  });

  it("hand out whole extents as they are, uncopied", async () => {
    const store = sqlRunStore(nodeSqlStorage(), { extentSize: EXTENT });
    await store.files.write("/w.bin", [new Uint8Array(3 * EXTENT + 5)]);
    const sizes: number[] = [];
    for await (const part of store.files.read("/w.bin")) sizes.push(part.buffer.byteLength);
    expect(sizes).toEqual([EXTENT, EXTENT, EXTENT, 5]);
  });
});
