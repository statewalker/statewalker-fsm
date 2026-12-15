// run.json is written only when it changes beyond its stamp (statewalker-fsm#265): rewritten at
// every leaf entry, its `pinned` closure made a run's write traffic grow as the square of its
// depth. A working (or committed) run.json may then be older than its snapshots; readers fold in
// the log after the older of the two stamps (history.ts, restoreLatest and restore).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { runShape } from "../../src/conformance/index.ts";
import { filesRunStore, parseRunPath, RUN_RECORD, type RunStore } from "../../src/core/index.ts";
import { writeCheckpoint } from "../../src/history/checkpoint.ts";
import type { RunRecord } from "../../src/history/records.ts";
import { nodeBundler } from "../../src/node/index.ts";

const record = (stamp: string, extra: Partial<RunRecord> = {}): RunRecord => ({
  layout: 2,
  run: "r",
  process: "P",
  hash: "h",
  pinned: ["h", "h1", "h2"],
  owner: { kind: "person", id: "a" },
  status: "running",
  startedAt: 0,
  stamp,
  ...extra,
});

/** The bytes written to each kind of run file (core/layout.ts's `parseRunPath`). */
function counting(store: RunStore) {
  const bytes: Record<string, number> = {};
  const writes: Record<string, number> = {};
  const add = (path: string, n: number) => {
    const inRun = /^\/runs\/[^/]+\/(.*)$/.exec(path)?.[1];
    const kind = (inRun && parseRunPath(inRun)?.kind) || "other";
    bytes[kind] = (bytes[kind] ?? 0) + n;
    writes[kind] = (writes[kind] ?? 0) + 1;
  };
  const files = new Proxy(store.files, {
    get(target, key) {
      if (key === "write") {
        return async (path: string, content: Iterable<Uint8Array> | AsyncIterable<Uint8Array>) => {
          const chunks: Uint8Array[] = [];
          for await (const c of content as AsyncIterable<Uint8Array>) chunks.push(c);
          add(
            path,
            chunks.reduce((n, c) => n + c.length, 0),
          );
          return target.write(path, chunks);
        };
      }
      const value = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  return { store: { ...store, files } as RunStore, bytes, writes };
}

describe("run.json write traffic (statewalker-fsm#265)", () => {
  it("a checkpoint whose record differs from the one written only by its stamp keeps run.json", async () => {
    const files = new MemFilesApi();
    const { store, writes } = counting(filesRunStore(files));
    const first = record("s1");
    expect(await writeCheckpoint(store.files, "r", first, [])).toEqual([RUN_RECORD]);
    expect(await writeCheckpoint(store.files, "r", record("s2"), [], first)).toEqual([]);
    expect(writes.record).toBe(1);
    // Any other field written again: shared data, status, the pinned closure.
    const shared = record("s3", { shared: { "a.txt": "s3" } });
    expect(await writeCheckpoint(store.files, "r", shared, [], first)).toEqual([RUN_RECORD]);
    const ended = record("s4", { shared: { "a.txt": "s3" }, status: "completed", endedAt: 5 });
    expect(await writeCheckpoint(store.files, "r", ended, [], shared)).toEqual([RUN_RECORD]);
    const migrated = record("s5", { pinned: ["h", "h3"] });
    expect(await writeCheckpoint(store.files, "r", migrated, [], first)).toEqual([RUN_RECORD]);
    expect(writes.record).toBe(4);
  });

  it("the bytes of run.json a chain writes grow linearly with its depth", async () => {
    const measure = async (depth: number) => {
      let counted: ReturnType<typeof counting> | undefined;
      const host = {
        bundler: nodeBundler(),
        runStore: () => {
          counted = counting(filesRunStore(new MemFilesApi()));
          return counted.store;
        },
        archiveStore: () => ({ files: new MemFilesApi() }),
      };
      await runShape(host, { depth, width: 1 });
      return counted?.bytes.record ?? 0;
    };
    const [small, large] = [await measure(15), await measure(45)];
    // Linear: ×3 from depth 15 to 45 (×9 when it is quadratic, as it was).
    expect(large / small).toBeLessThan(4.5);
  });
});
