// Run files in the history: uploaded inputs are committed with their answer; openFile reads a
// run URI at the latest run commit or, with ?at=, as the file was at that history entry.
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import {
  type AccessPolicy,
  type Actor,
  FileTransferError,
  type ManualClock,
} from "../../src/core/index.ts";
import { createHistory, type History } from "../../src/history/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const stranger: Actor = { kind: "person", id: "stranger" };
const policy: AccessPolicy = { can: (a) => a.id !== "stranger", hasRole: () => false };
const text = (b: Uint8Array) => new TextDecoder().decode(b);
async function* chunks(...parts: string[]) {
  for (const p of parts) yield new TextEncoder().encode(p);
}
async function collect(content: AsyncIterable<Uint8Array>) {
  let s = "";
  for await (const b of content) s += text(b);
  return s;
}
const refused = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    if (e instanceof FileTransferError) return e.code;
    throw e;
  }
  throw new Error("not refused");
};

/** Write writes v1, then v2 (a step later), then asks for scans; Done ends. */
function filesLibrary() {
  return library(
    [
      { key: "Write", events: { next: "Next." }, outputs: { files: [{ path: "doc.md" }] } },
      {
        key: "Collect",
        events: { done: "Collected." },
        outputs: { files: [{ path: "report.md" }], variables: [{ name: "answer" }] },
        asks: { scans: { kind: "files", message: "Upload the scans" } },
      },
    ],
    [
      ["", "*", "Write"],
      ["Write", "next", "Collect"],
      ["Collect", "done", ""],
    ],
    {
      "handlers/main/files.ts": [
        `export async function Write(ctx: any) {`,
        `  await ctx.files.write("doc.md", "v" + ctx.visit);`,
        `}`,
        `export async function Collect(ctx: any) {`,
        `  await ctx.files.write("doc.md", "v2");`,
        `  ctx.form("scans");`,
        `  await new Promise((r) => setTimeout(r, 5));`,
        `  await ctx.files.write("report.md", "the report");`,
        `  ctx.show("out", [{ kind: "file", path: "report.md" }]);`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/files.ts": [
        `export const Write = { watch: [], observe: () => "next" };`,
        `export const Collect = {`,
        `  watch: ["form:scans"],`,
        `  observe: (d: any) => {`,
        `    const f = d.get("form:scans");`,
        `    return f?.status === "answered" ? { event: "done", assign: { answer: f.answer } } : undefined;`,
        `  },`,
        `};`,
        ``,
      ].join("\n"),
    },
  );
}

async function setup() {
  let history: History | undefined;
  const env = await engineFor(filesLibrary(), {
    policy,
    extensions: (store) => {
      history = createHistory(store, { vcs: webrunVcs() });
      return [history.extension];
    },
  });
  const h = history as History;
  const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
  const data = env.engine.data("r1");
  if (!data) throw new Error("no data");
  await until(() => data.list().length === 2);
  return { ...env, history: h, run, data };
}

const address = { instance: "root", state: "Collect", key: "scans" };

describe("run files", () => {
  it("commits uploaded inputs with their answer, readable at the latest commit", async () => {
    const { engine, data, history, run } = await setup();
    const a = await engine.uploadFile(
      { run: "r1", address, field: "files", name: "a.txt", type: "text/plain", size: 10 },
      chunks("hello ", "scan"),
      user,
    );
    await data.answer(address, { action: "accept", value: { files: [a] } }, user);
    await run.finished;
    const opened = await history.openFile("r1", "run:root/inputs/scans/a.txt", { actor: user });
    expect(opened.reference).toEqual({
      uri: "run:root/inputs/scans/a.txt",
      name: "a.txt",
      size: 10,
      type: "text/plain",
      hash: a.hash,
    });
    expect(await collect(opened.content)).toBe("hello scan");
    // The answer entry and the commit that holds the files are one: restore at the answer's stamp.
    const entries = [];
    for await (const e of history.entries("r1", "root")) entries.push(e);
    const answer = entries.find((e) => e.type === "answer");
    const at = await history.openFile("r1", `run:root/inputs/scans/a.txt?at=${answer?.stamp}`, {
      actor: user,
    });
    expect(await collect(at.content)).toBe("hello scan");
    // The answer entry names who uploaded each file; restore folds it.
    expect(answer).toMatchObject({ uploadedBy: { "run:root/inputs/scans/a.txt": user } });
    const restored = await history.restore("r1", answer?.stamp);
    const request = restored.instances[0].stateData?.find((r) => r.key === "scans");
    expect(request).toMatchObject({
      request: { uploadedBy: { "run:root/inputs/scans/a.txt": user } },
    });
  });

  it("a shown file block is committed, so its reference can be opened at once", async () => {
    const { data, history } = await setup();
    await until(() => data.list().some((i) => i.record.key === "out"));
    const out = data.list().find((i) => i.record.key === "out")?.record;
    const block = out?.type === "view" ? out.blocks[0] : undefined;
    const uri = block?.kind === "file" ? block.file?.uri : undefined;
    expect(uri).toBe("run:root/data/report.md");
    const opened = await history.openFile("r1", uri as string, { actor: user });
    expect(await collect(opened.content)).toBe("the report");
  });

  it("a file above 1 MiB is committed as an LFS pointer and read through it, by range", async () => {
    const { engine, data, history, run, runStore } = await setup();
    const size = 2 * 1024 * 1024 + 3;
    const content = new Uint8Array(size).map((_, i) => (i * 13) & 0xff);
    async function* parts() {
      for (let i = 0; i < size; i += 65536) yield content.subarray(i, i + 65536);
    }
    const a = await engine.uploadFile(
      {
        run: "r1",
        address,
        field: "files",
        name: "scan.bin",
        type: "application/octet-stream",
        size,
      },
      parts(),
      user,
    );
    await data.answer(address, { action: "accept", value: { files: [a] } }, user);
    await run.finished;
    expect(
      await runStore.files.exists(
        `/runs/r1/.git/lfs/objects/${a.hash.slice(0, 2)}/${a.hash.slice(2, 4)}/${a.hash}`,
      ),
    ).toBe(true);
    const opened = await history.openFile("r1", "run:root/inputs/scans/scan.bin", {
      actor: user,
      range: { start: 1024 * 1024, length: 5 },
    });
    expect(opened.reference).toMatchObject({ size, hash: a.hash });
    const got: number[] = [];
    for await (const b of opened.content) got.push(...b);
    expect(got).toEqual([...content.subarray(1024 * 1024, 1024 * 1024 + 5)]);
  });

  it("a range of a large file in the run folder is read by range, never whole into memory", async () => {
    const { engine, data, history, run, runStore } = await setup();
    const size = 2 * 1024 * 1024 + 3;
    const content = new Uint8Array(size).map((_, i) => (i * 7) & 0xff);
    async function* parts() {
      for (let i = 0; i < size; i += 65536) yield content.subarray(i, i + 65536);
    }
    const a = await engine.uploadFile(
      {
        run: "r1",
        address,
        field: "files",
        name: "big.bin",
        type: "application/octet-stream",
        size,
      },
      parts(),
      user,
    );
    await data.answer(address, { action: "accept", value: { files: [a] } }, user);
    await run.finished;
    // Record every read of the file, in the run folder or as its LFS object.
    const files = runStore.files;
    const read = files.read.bind(files);
    const reads: { path: string; start?: number; length?: number; largest: number }[] = [];
    files.read = (path, options) => {
      const record = { path, start: options?.start, length: options?.length, largest: 0 };
      if (path.endsWith("/big.bin") || path.includes(a.hash)) reads.push(record);
      const it = read(path, options);
      return (async function* () {
        for await (const b of it) {
          record.largest = Math.max(record.largest, b.length);
          yield b;
        }
      })();
    };
    const opened = await history.openFile("r1", "run:root/inputs/scans/big.bin", {
      actor: user,
      range: { start: 1024 * 1024, length: 5 },
    });
    const got: number[] = [];
    for await (const b of opened.content) got.push(...b);
    files.read = read;
    expect(got).toEqual([...content.subarray(1024 * 1024, 1024 * 1024 + 5)]);
    expect(opened.reference).toMatchObject({ size, hash: a.hash });
    // Every read of the file (in the run folder, or its LFS object) is the requested range.
    expect(reads.length).toBeGreaterThan(0);
    expect(reads.every((r) => r.length === 5 && r.largest <= 5)).toBe(true);
  });

  it("reads a range of a file", async () => {
    const { engine, data, history, run } = await setup();
    const a = await engine.uploadFile(
      { run: "r1", address, field: "files", name: "a.txt", type: "text/plain", size: 10 },
      chunks("0123456789"),
      user,
    );
    await data.answer(address, { action: "accept", value: { files: [a] } }, user);
    await run.finished;
    const opened = await history.openFile("r1", "run:root/inputs/scans/a.txt", {
      actor: user,
      range: { start: 3, length: 4 },
    });
    expect(await collect(opened.content)).toBe("3456");
    expect(opened.reference.size).toBe(10);
  });

  it("reads a file as it was at a history entry with ?at=", async () => {
    const { history } = await setup();
    const writes = [];
    for await (const e of history.entries("r1", "root"))
      if (e.type === "write" && e.path === "doc.md") writes.push(e);
    expect(await Promise.all(writes.map((w) => history.writeContent("r1", w)))).toEqual([
      "v1",
      "v2",
    ]);
    const first = await history.openFile("r1", `run:root/data/doc.md?at=${writes[0].stamp}`, {
      actor: user,
    });
    expect(await collect(first.content)).toBe("v1");
    expect(first.reference.uri).toBe(`run:root/data/doc.md?at=${writes[0].stamp}`);
    const latest = await history.openFile("r1", "run:root/data/doc.md", { actor: user });
    expect(await collect(latest.content)).toBe("v2");
  });

  it.each([
    ["a URI leaving the run", "run:root/data/../log/x", "invalid"],
    ["a file that is not there", "run:root/data/none.md", "not-found"],
  ])("refuses %s", async (_name, uri, code) => {
    const { history } = await setup();
    expect(await refused(history.openFile("r1", uri, { actor: user }))).toBe(code);
  });

  it("reads need run.read", async () => {
    const { history } = await setup();
    expect(await refused(history.openFile("r1", "run:root/data/doc.md", { actor: stranger }))).toBe(
      "not-readable",
    );
  });

  it("expired uploads are dropped by the sweep", async () => {
    const { engine, clock, runStore } = await setup();
    await engine.uploadFile(
      { run: "r1", address, field: "files", name: "a.txt", type: "text/plain", size: 1 },
      chunks("x"),
      user,
    );
    (clock as unknown as ManualClock).advance(25 * 3600_000);
    await engine.expireUploads();
    expect(await runStore.files.exists("/uploads/r1")).toBe(false);
  });
});
