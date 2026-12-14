// Every reader of file text decodes each read with a decoder of its own (statewalker-fsm#273): a
// module-level streaming TextDecoder shared by two reads in flight completed a character cut
// between two chunks of one file with the bytes of the other, and both texts came out corrupt.
// Each kind of reader is read twice at once from a store that gives one byte at a time.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { filesRunStore, type RunFiles, utf8Text } from "../../src/core/index.ts";
import { readBundleFiles } from "../../src/core/library-layout.ts";
import { stagedFiles } from "../../src/core/staged-files.ts";
import { debugStore } from "../../src/debug/debug-store.ts";
import { createEngineApi } from "../../src/debug/index.ts";
import type { RunRecord, SnapshotRecord } from "../../src/history/index.ts";
import {
  readRunRecord,
  readSnapshot,
  writeRunRecord,
  writeSnapshot,
} from "../../src/history/run-files.ts";
import {
  readVisitCheckpoints,
  writeVisitCheckpoints,
} from "../../src/history/visit-checkpoints.ts";
import { byteByByte, oneByteAtATime } from "../byte-by-byte.ts";
import { engineFor, library, user } from "../helpers.ts";

const encoder = new TextEncoder();
/** Two texts whose characters take 2 and 3 bytes: a mixed-up read cannot give either back. */
const A = "éé";
const B = "€€";

const memory = () => new MemFilesApi() as unknown as RunFiles;
async function* bytesOf(text: string) {
  yield encoder.encode(text);
}

describe("utf8Text: a read's whole text", () => {
  it("two reads at once each get their own text", async () => {
    const [a, b] = await Promise.all([
      utf8Text(oneByteAtATime(bytesOf(A))),
      utf8Text(oneByteAtATime(bytesOf(B))),
    ]);
    expect([a, b]).toEqual([A, B]);
  });

  it("keeps a 4-byte character cut between chunks, and gives nothing for no bytes", async () => {
    expect(await utf8Text(oneByteAtATime(bytesOf("a😀b")))).toBe("a😀b");
    expect(await utf8Text(bytesOf(""))).toBe("");
  });

  it("does not hold a cut character over to the next read when a read ends cut", async () => {
    // The first read ends in the middle of "é": its decoder flushes a replacement character.
    async function* cut() {
      yield encoder.encode(A).subarray(0, 1);
    }
    expect(await utf8Text(cut())).toBe("�");
    expect(await utf8Text(bytesOf(B))).toBe(B);
  });
});

describe("two reads at once of", () => {
  it("snapshots", async () => {
    const files = byteByByte();
    const snapshot = (instance: string, value: string) =>
      ({ instance, stamp: "s1", variables: { text: value } }) as unknown as SnapshotRecord;
    await writeSnapshot(files, "r1", snapshot("root.1", A));
    await writeSnapshot(files, "r1", snapshot("root.2", B));
    const [a, b] = await Promise.all([
      readSnapshot(files, "r1", "root.1"),
      readSnapshot(files, "r1", "root.2"),
    ]);
    expect([a?.variables, b?.variables]).toEqual([{ text: A }, { text: B }]);
  });

  it("run records", async () => {
    const files = byteByByte();
    const record = (run: string, process: string) =>
      ({ layout: 2, run, process, stamp: "s1" }) as unknown as RunRecord;
    await writeRunRecord(files, "r1", record("r1", A));
    await writeRunRecord(files, "r2", record("r2", B));
    // No retries: a torn read is not tried again, so a mixed-up text shows.
    const [a, b] = await Promise.all([
      readRunRecord(files, "r1", { retries: 0 }),
      readRunRecord(files, "r2", { retries: 0 }),
    ]);
    expect([a?.process, b?.process]).toEqual([A, B]);
  });

  it("debug records (Run control)", async () => {
    const files = memory();
    const store = debugStore(files);
    await store.writeControl({ run: "r1", paused: true, breakpoints: [{ state: A }] } as never);
    await store.writeControl({ run: "r2", paused: true, breakpoints: [{ state: B }] } as never);
    await store.flush("r1");
    await store.flush("r2");
    const slow = debugStore(byteByByte(files));
    const [a, b] = await Promise.all([slow.readControl("r1"), slow.readControl("r2")]);
    expect([a?.breakpoints, b?.breakpoints]).toEqual([[{ state: A }], [{ state: B }]]);
  });

  it("log files (visit checkpoints, read all at once)", async () => {
    const files = byteByByte();
    const s1 = "20260101T000000000Z-000001";
    const s2 = "20260101T000000000Z-000002";
    const open = (state: string) => [{ state, visit: 1, depth: 0, from: s1 }] as never;
    await writeVisitCheckpoints(files, "r1", s1, [{ instance: "root", stamp: s1, open: open(A) }]);
    await writeVisitCheckpoints(files, "r1", s2, [
      { instance: "root.1", stamp: s2, open: open(B) },
    ]);
    const read = await readVisitCheckpoints(files, "r1");
    const states = [...read.values()].flatMap((checkpoints) =>
      checkpoints.flatMap((c) => c.open.map((v) => v.state)),
    );
    expect(states.sort()).toEqual([A, B].sort());
  });

  it("published bundles' files", async () => {
    const files = memory();
    const bundle = (hash: string, text: string) =>
      files.write(`/bundles/${hash}/handlers/main.ts`, [encoder.encode(text)]);
    const h1 = "a".repeat(64);
    const h2 = "b".repeat(64);
    await bundle(h1, A);
    await bundle(h2, B);
    const slow = byteByByte(files);
    const [a, b] = await Promise.all([readBundleFiles(slow, h1), readBundleFiles(slow, h2)]);
    expect([a?.["handlers/main.ts"], b?.["handlers/main.ts"]]).toEqual([A, B]);
  });

  it("staged changes", async () => {
    const files = byteByByte();
    const one = stagedFiles(files, "/w1", "/s1");
    const two = stagedFiles(files, "/w2", "/s2");
    await one.files.write("/w1/x.txt", [encoder.encode(A)]);
    await two.files.write("/w2/x.txt", [encoder.encode(B)]);
    const [a, b] = await Promise.all([one.changes(), two.changes()]);
    expect([a[0]?.content, b[0]?.content]).toEqual([A, B]);
  });

  it("files a trigger watches", async () => {
    const env = await engineFor(
      library(
        [{ key: "Read", events: { done: "Done." }, outputs: { variables: [{ name: "seen" }] } }],
        [
          ["", "*", "Read"],
          ["Read", "done", ""],
        ],
        {
          "handlers/main/read.ts": [
            `export async function Read(ctx: any) {`,
            `  await ctx.files.write("a.txt", ${JSON.stringify(A)});`,
            `  await ctx.files.write("b.txt", ${JSON.stringify(B)});`,
            `}`,
            ``,
          ].join("\n"),
          "triggers/read.ts": [
            `export const Read = { watch: ["file:/a.txt", "file:/b.txt"], observe: (d: any) => {`,
            `  const a = d.get("file:/a.txt"), b = d.get("file:/b.txt");`,
            `  return a !== undefined && b !== undefined`,
            `    ? { event: "done", assign: { seen: a + "|" + b } } : undefined; } };`,
            ``,
          ].join("\n"),
        },
      ),
      { runStore: filesRunStore(byteByByte()) },
    );
    const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    await run.finished;
    expect(run.snapshot()[0].variables.seen).toBe(`${A}|${B}`);
  });

  it("instance files, as the views read them (the engine API)", async () => {
    const env = await engineFor(
      library(
        [{ key: "Write", events: { done: "Done." }, outputs: { files: [{ path: "a.txt" }] } }],
        [
          ["", "*", "Write"],
          ["Write", "done", ""],
        ],
        {
          "handlers/main/write.ts": [
            `export async function Write(ctx: any) {`,
            `  await ctx.files.write("a.txt", ${JSON.stringify(A)});`,
            `  await ctx.files.write("b.txt", ${JSON.stringify(B)});`,
            `}`,
            ``,
          ].join("\n"),
          // The run waits in Write: the engine API reads a live run's files.
          "triggers/write.ts": `export const Write = { watch: ["file:/b.txt"], observe: () => undefined };\n`,
        },
      ),
      { runStore: filesRunStore(byteByByte()) },
    );
    await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    while (!(await env.runStore.files.exists("/runs/r1/instances/root/data/b.txt"))) {
      await new Promise((resolve) => setTimeout(resolve, 1));
    }
    const api = createEngineApi({ engine: env.engine } as never);
    const [a, b] = await Promise.all([
      api.readFile(user, "r1", "root", "a.txt"),
      api.readFile(user, "r1", "root", "b.txt"),
    ]);
    expect([a, b]).toEqual([A, B]);
  });
});
