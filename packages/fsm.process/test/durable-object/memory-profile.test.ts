// The memory profile of the Durable Object hosts (statewalker-fsm#412): a host has 128 MB, so the
// SQL run store reads at most `wholeReadLimit` bytes of file content per query (a long read pages
// in pieces of that size), and the profile the hosts use sets 1 MiB.
import { describe, expect, it } from "vitest";
import { DURABLE_OBJECT_MEMORY_PROFILE, sqlRunStore } from "../../src/durable-object/index.ts";
import { nodeSqlStorage } from "./node-sql-storage.ts";

const KiB = 1024;
const MiB = 1024 * KiB;

/** A storage that records the most content bytes one query returned. */
function measuredStorage() {
  const storage = nodeSqlStorage();
  const measured = { maxBytes: 0 };
  const exec = storage.sql.exec.bind(storage.sql);
  storage.sql.exec = ((query: string, ...bindings: unknown[]) => {
    const out = exec(query, ...bindings) as unknown as Array<Record<string, unknown>>;
    let bytes = 0;
    for (const row of out) if (row.data instanceof Uint8Array) bytes += row.data.length;
    if (bytes > measured.maxBytes) measured.maxBytes = bytes;
    return out as never;
  }) as typeof storage.sql.exec;
  return { storage, measured };
}

function content(size: number): Uint8Array {
  const out = new Uint8Array(size);
  for (let i = 0; i < size; i++) out[i] = (i * 31 + (i >> 8)) & 0xff;
  return out;
}

async function readAll(stream: AsyncIterable<Uint8Array>): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let n = 0;
  for await (const p of stream) {
    parts.push(p);
    n += p.length;
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

describe("the SQL run store's reads under wholeReadLimit", () => {
  it("never returns more than wholeReadLimit bytes of content in one query, a long read included", async () => {
    const { storage, measured } = measuredStorage();
    const store = sqlRunStore(storage, { wholeReadLimit: 1 * MiB });
    const bytes = content(6 * MiB + 123);
    await store.files.write("/big", [bytes]);
    measured.maxBytes = 0;
    const got = await readAll(store.files.read("/big"));
    expect(Buffer.from(got).equals(Buffer.from(bytes))).toBe(true);
    expect(measured.maxBytes).toBeGreaterThan(0);
    expect(measured.maxBytes).toBeLessThanOrEqual(1 * MiB);
    // a range inside the file too
    measured.maxBytes = 0;
    const range = await readAll(store.files.read("/big", { start: 300 * KiB, length: 3 * MiB }));
    expect(
      Buffer.from(range).equals(Buffer.from(bytes.subarray(300 * KiB, 300 * KiB + 3 * MiB))),
    ).toBe(true);
    expect(measured.maxBytes).toBeLessThanOrEqual(1 * MiB + 256 * KiB);
  });

  it("keeps today's default: a read of up to 8 MiB is one query", async () => {
    const { storage, measured } = measuredStorage();
    const store = sqlRunStore(storage);
    await store.files.write("/big", [content(6 * MiB)]);
    measured.maxBytes = 0;
    await readAll(store.files.read("/big"));
    expect(measured.maxBytes).toBe(6 * MiB);
  });
});

describe("DURABLE_OBJECT_MEMORY_PROFILE", () => {
  it("bounds the run store's reads, the checkpoints and the git layer for a 128 MB object", () => {
    const p = DURABLE_OBJECT_MEMORY_PROFILE;
    expect(p.wholeReadLimit).toBe(1 * MiB);
    expect(p.restoreCheckpointBytes).toBeLessThanOrEqual(16 * MiB);
    expect(p.vcs.deltaWindow).toBeLessThanOrEqual(16 * MiB);
    expect(p.vcs.bigFileThreshold).toBe(1 * MiB);
    expect(p.vcs.resolvedBaseCache).toBeLessThanOrEqual(16 * MiB);
    expect(Object.isFrozen(p)).toBe(true);
  });
});
