// A large file's write is logged by reference (statewalker-fsm#227, option B, run layout 3): the
// `write` entry holds the content's SHA-256 and size, the content is stored once as the run's
// object, which the commit reuses, and every reader resolves the reference.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { dataPath, logFolder, type RunStore } from "../../src/core/index.ts";
import {
  checkLayout,
  createHistory,
  type History,
  type HistoryEntry,
  LAYOUT_VERSION,
  REF_THRESHOLD,
  refersByContent,
  type WriteEntry,
  writeRefOf,
} from "../../src/history/index.ts";
import { heldBytes } from "../held-bytes.ts";
import { engineFor, library, user } from "../helpers.ts";

const SIZE = REF_THRESHOLD + 7;
const V1 = `${"a".repeat(SIZE - 1)}1`;
const V2 = `${"€".repeat(Math.ceil(SIZE / 3))}2`;

function appendingStore(): RunStore {
  const files = new MemFilesApi();
  return {
    files,
    async append(path, bytes) {
      const parts: Uint8Array[] = [];
      if (await files.exists(path)) for await (const part of files.read(path)) parts.push(part);
      await files.write(path, [...parts, bytes]);
    },
  };
}

/** One writes big.txt (V1) and small.txt; Two rewrites big.txt (V2) and removes small.txt. */
function refsLibrary() {
  return library(
    [
      { key: "One", events: { next: "Next." }, outputs: { files: [{ path: "big.txt" }] } },
      { key: "Two", events: { done: "Done." }, outputs: { files: [{ path: "big.txt" }] } },
    ],
    [
      ["", "*", "One"],
      ["One", "next", "Two"],
      ["Two", "done", ""],
    ],
    {
      "handlers/main/refs.ts": [
        `export async function One(ctx: any) {`,
        `  await ctx.files.write("big.txt", "a".repeat(${SIZE - 1}) + "1");`,
        `  await ctx.files.write("small.txt", "small");`,
        `}`,
        `export async function Two(ctx: any) {`,
        `  await ctx.files.write("big.txt", "€".repeat(${Math.ceil(SIZE / 3)}) + "2");`,
        `  await ctx.files.remove("small.txt");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/refs.ts": [
        `export const One = { watch: ["file:/small.txt"], observe: (d: any) =>`,
        `  d.get("file:/small.txt") !== undefined ? "next" : undefined };`,
        `export const Two = { watch: ["file:/small.txt"], observe: (d: any) =>`,
        `  d.get("file:/small.txt") === undefined ? "done" : undefined };`,
        ``,
      ].join("\n"),
    },
  );
}

async function run(vcs = true) {
  const held = heldBytes(appendingStore(), Number.POSITIVE_INFINITY);
  let history: History | undefined;
  const env = await engineFor(refsLibrary(), {
    runStore: held.store,
    extensions: (store) => {
      history = createHistory(store, vcs ? { vcs: webrunVcs() } : {});
      return [history.extension];
    },
  });
  const started = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
  await started.finished;
  const h = history as History;
  const writes: WriteEntry[] = [];
  for await (const e of h.entries("r1", "root")) if (e.type === "write") writes.push(e);
  return { held, history: h, writes, runStore: held.store };
}

async function text(content: AsyncIterable<Uint8Array>) {
  const decoder = new TextDecoder();
  let out = "";
  for await (const part of content) out += decoder.decode(part, { stream: true });
  return out + decoder.decode();
}

const sha256 = async (value: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

describe("large writes by reference", () => {
  it("log a reference, the content stored once as the run's object, reused by the commit", async () => {
    const { held, history, writes, runStore } = await run();
    expect((await history.record("r1"))?.layout).toBe(LAYOUT_VERSION);
    const [one, small, two, removed] = writes;
    expect(writeRefOf(one)).toEqual({ ref: await sha256(V1), size: SIZE });
    expect("content" in one).toBe(false);
    expect(writeRefOf(two)).toEqual({
      ref: await sha256(V2),
      size: new TextEncoder().encode(V2).length,
    });
    expect(small).toMatchObject({ path: "small.txt", content: "small" });
    expect(removed).toMatchObject({ path: "small.txt", content: null });
    // The log holds no file's text: every line is short.
    for await (const e of runStore.files.list(logFolder("r1", "root"))) {
      for await (const part of runStore.files.read(e.path)) expect(part.length).toBeLessThan(8192);
    }
    // Each version's object is written once: by the write, never again by the commit.
    const objects = [...held.written].filter(([path]) => path.includes("/.git/lfs/"));
    expect(objects.map(([, n]) => n).sort()).toEqual(
      [SIZE, new TextEncoder().encode(V2).length].sort(),
    );
    expect(await history.writeContent("r1", one)).toBe(V1);
    expect(await history.writeContent("r1", two)).toBe(V2);
    expect(await history.writeContent("r1", small)).toBe("small");
    expect(await history.writeContent("r1", removed)).toBe(null);
  });

  it("are resolved where a file is read as it was at a stamp", async () => {
    const { history, writes } = await run();
    const [one, , two] = writes;
    const at = async (stamp: string) =>
      text(
        (await history.openFile("r1", `run:root/data/big.txt?at=${stamp}`, { actor: user }))
          .content,
      );
    expect(await at(one.stamp)).toBe(V1);
    expect(await at(two.stamp)).toBe(V2);
    const restored = await history.restore("r1", one.stamp);
    expect(await restored.read("root", "big.txt")).toBe(V1);
    expect(new TextDecoder().decode(await restored.readFile(dataPath("root", "big.txt")))).toBe(V1);
  });

  it("refer to the text each write gave, even when two writes of one file overlap", async () => {
    let history: History | undefined;
    const env = await engineFor(
      library(
        [{ key: "Both", events: { done: "Done." }, outputs: { files: [{ path: "done.txt" }] } }],
        [
          ["", "*", "Both"],
          ["Both", "done", ""],
        ],
        {
          "handlers/main/both.ts": [
            `export async function Both(ctx: any) {`,
            `  await Promise.all([`,
            `    ctx.files.write("big.txt", "a".repeat(${SIZE - 1}) + "1"),`,
            `    ctx.files.write("big.txt", "€".repeat(${Math.ceil(SIZE / 3)}) + "2"),`,
            `  ]);`,
            `  await ctx.files.write("done.txt", "1");`,
            `}`,
            ``,
          ].join("\n"),
          "triggers/both.ts": [
            `export const Both = { watch: ["file:/done.txt"], observe: (d: any) =>`,
            `  d.get("file:/done.txt") !== undefined ? "done" : undefined };`,
            ``,
          ].join("\n"),
        },
      ),
      {
        runStore: appendingStore(),
        extensions: (store) => {
          history = createHistory(store, { vcs: webrunVcs() });
          return [history.extension];
        },
      },
    );
    const started = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    await started.finished;
    const h = history as unknown as History;
    const refs: string[] = [];
    for await (const e of h.entries("r1", "root")) {
      const ref = e.type === "write" ? writeRefOf(e) : undefined;
      if (ref) refs.push(ref.ref);
    }
    expect(refs.sort()).toEqual([await sha256(V1), await sha256(V2)].sort());
  });

  it("stay inline without a run repository", async () => {
    const { writes } = await run(false);
    expect(writes[0]).toMatchObject({ path: "big.txt", content: V1 });
    expect(writeRefOf(writes[0])).toBeUndefined();
  });

  it("only from layout 3, and only above the threshold", () => {
    expect(refersByContent(3, REF_THRESHOLD + 1)).toBe(true);
    expect(refersByContent(3, REF_THRESHOLD)).toBe(false);
    expect(refersByContent(1, REF_THRESHOLD * 4)).toBe(false);
    const inline: HistoryEntry = {
      type: "write",
      stamp: "s",
      instance: "root",
      path: "a",
      content: "x",
    };
    expect(writeRefOf(inline)).toBeUndefined();
  });

  it("runs of layouts 1 and 2 still read; an unknown layout does not", () => {
    expect(() => checkLayout("r", { layout: 1 })).not.toThrow();
    expect(() => checkLayout("r", { layout: 2 })).not.toThrow();
    expect(() => checkLayout("r", { layout: LAYOUT_VERSION })).not.toThrow();
    expect(() => checkLayout("r", { layout: LAYOUT_VERSION + 1 })).toThrow(/layouts/);
  });
});
