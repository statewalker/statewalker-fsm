// Large inline data in snapshots (statewalker-root#664): when an instance's inline data (its
// variables, its item, its state data records) is above INLINE_DATA_LIMIT, its largest values move
// to content-addressed blobs (`instances/<i>/blobs/<sha256>.json`) the snapshot names in `refs`.
// A snapshot without large data is byte-identical to layout 1's.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { setup, user } from "../../src/conformance/index.ts";
import {
  blobPath,
  filesRunStore,
  INLINE_DATA_LIMIT,
  type InstanceSnapshot,
  runFilePath,
  snapshotPath,
} from "../../src/core/index.ts";
import type { SnapshotRecord } from "../../src/history/index.ts";
import { encodeRecordFile } from "../../src/history/run-files.ts";
import { externalize, resolveRefs } from "../../src/history/snapshot-blobs.ts";
import { nodeBundler } from "../../src/node/index.ts";

const big = (n: number, c = "x") => c.repeat(n);
const snapshot = (variables: Record<string, unknown>, extra: Partial<SnapshotRecord> = {}) =>
  ({
    instance: "root",
    process: "P",
    hash: "h",
    step: 1,
    status: "running",
    machine: { path: ["P", "A"] },
    visits: { P: 1, A: 1 },
    variables,
    stamp: "s1",
    ...extra,
  }) as SnapshotRecord;

const resolveFrom = (blobs: Map<string, Uint8Array>) => (hash: string) => {
  const bytes = blobs.get(hash);
  return Promise.resolve(bytes && new TextDecoder().decode(bytes));
};

describe("snapshot blobs", () => {
  it("leaves a snapshot under the limit as it is, byte for byte", () => {
    const s = snapshot({ a: 1, text: big(10_000) });
    const { record, blobs } = externalize(s);
    expect(blobs.size).toBe(0);
    expect(encodeRecordFile({ kind: "snapshot", record })).toEqual(
      encodeRecordFile({ kind: "snapshot", record: s }),
    );
    expect("refs" in record).toBe(false);
  });

  it("moves the largest values out until the rest fits, and reads them back", async () => {
    const s = snapshot({ huge: big(300_000), mid: big(5_000, "m"), small: big(100, "s"), n: 2 });
    const { record, blobs } = externalize(s);
    expect(Object.keys(record.refs ?? {})).toEqual(["/variables/huge"]);
    expect(record.variables).toEqual({ mid: big(5_000, "m"), small: big(100, "s"), n: 2 });
    expect(blobs.size).toBe(1);
    expect(await resolveRefs(record, resolveFrom(blobs))).toEqual(s);
  });

  it("moves an item and state data records, keeping values under 4 KiB inline", async () => {
    const request = {
      type: "request",
      state: "A",
      visit: 1,
      key: "q",
      request: { id: "q", message: big(200_000) },
    };
    const s = snapshot(
      { tiny: Array.from({ length: 200 }, (_, i) => i) },
      { item: { text: big(150_000) }, stateData: [request] as never },
    );
    // A limit of 1,000 bytes: both large values move, the small array stays.
    const { record, blobs } = externalize(s, 1_000);
    expect(Object.keys(record.refs ?? {}).sort()).toEqual(["/item", "/stateData/0"]);
    expect(record.item).toBeUndefined();
    expect(record.stateData).toEqual([null]);
    expect(blobs.size).toBe(2);
    expect(await resolveRefs(record, resolveFrom(blobs))).toEqual(s);
  });

  it("names a value by its content: the same value is one blob", () => {
    const value = big(INLINE_DATA_LIMIT + 1);
    const a = externalize(snapshot({ a: value }));
    const b = externalize(snapshot({ b: value }));
    expect(Object.values(a.record.refs ?? {})).toEqual(Object.values(b.record.refs ?? {}));
  });

  it("refuses a snapshot whose blob is missing", async () => {
    const { record } = externalize(snapshot({ huge: big(300_000) }));
    await expect(resolveRefs(record, () => Promise.resolve(undefined))).rejects.toThrow(/blob/);
  });
});

describe("snapshot blobs in a run", () => {
  const files = {
    "Big/process.json": `${JSON.stringify({ name: "Big", version: 1, description: "Big data." })}\n`,
    "Big/process.fsm.json": `${JSON.stringify({
      key: "Big",
      description: "Hold big data.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Hold"],
        ["Hold", "again", "Hold"],
        ["Hold", "done", ""],
      ],
      states: [
        {
          key: "Hold",
          description: "Hold it.",
          outcome: "Held.",
          outputs: { variables: [{ name: "data", required: false }] },
          events: { again: "Again.", done: "Done." },
        },
      ],
    })}\n`,
    "Big/handlers/main/hold.ts": `export function Hold(ctx: any) {\n  ctx.variables.data = "${"d".repeat(10)}".repeat(30_000) + ctx.visit;\n}\n`,
    "Big/triggers/hold.ts": `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Hold = observe({ watch: ["var:data"] }, (d) => ((d.get("state:visit") as number) < 3 ? "again" : undefined));\n`,
  };

  it("writes the large variable as a blob, and restores and resumes the run with it", async () => {
    const s = await setup(
      { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
      files,
    );
    await s.engine.start({ process: s.hashes.get("Big") as string, actor: user, runId: "b" });
    await s.history.settled("b");
    const stored = s.runStore.files;
    let text = "";
    for await (const bytes of stored.read(runFilePath("b", snapshotPath("root")))) {
      text += new TextDecoder().decode(bytes);
    }
    expect(text.length).toBeLessThan(10_000);
    const refs = JSON.parse(text).refs as Record<string, string>;
    expect(Object.keys(refs)).toEqual(["/variables/data"]);
    expect(await stored.exists(runFilePath("b", blobPath("root", refs["/variables/data"])))).toBe(
      true,
    );
    const state = await s.history.restore("b");
    const root = state.instances.find((i) => i.instance === "root") as InstanceSnapshot;
    expect((root.variables.data as string).length).toBe(300_001);
    expect((root.variables.data as string).startsWith("dddd")).toBe(true);
    const other = s.another();
    const resumed = await other.history.resume("b");
    await other.history.settled("b");
    expect((resumed.snapshot()[0].variables.data as string).length).toBe(300_001);
  });
});
