// A folder of a run downloaded as one archive (statewalker-root#649): an instance whole, a folder
// of its data or inputs, or the shared data, as zip or tar.gz, made on the fly and streamed; as the
// run folder holds it, or with ?at= as it was at a history entry. Needs run.read.
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { type AccessPolicy, type Actor, FileTransferError } from "../../src/core/index.ts";
import { createHistory, type History } from "../../src/history/index.ts";
import { readArchive, readArchiveText } from "../archive-reader.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const stranger: Actor = { kind: "person", id: "stranger" };
const policy: AccessPolicy = { can: (a) => a.id !== "stranger", hasRole: () => false };
async function* chunks(...parts: string[]) {
  for (const p of parts) yield new TextEncoder().encode(p);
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

/** Write writes doc.md (v1) and notes/a.md, then Collect rewrites doc.md (v2) and asks for scans. */
function filesLibrary() {
  return library(
    [
      { key: "Write", events: { next: "Next." }, outputs: { files: [{ path: "doc.md" }] } },
      {
        key: "Collect",
        events: { done: "Collected." },
        outputs: { files: [{ path: "report.md" }] },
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
        `  await ctx.files.write("doc.md", "v1");`,
        `  await ctx.files.write("notes/a.md", "note a");`,
        `}`,
        `export async function Collect(ctx: any) {`,
        `  await ctx.files.write("doc.md", "v2");`,
        `  ctx.form("scans");`,
        `  await new Promise((r) => setTimeout(r, 5));`,
        `  await ctx.files.write("report.md", "the report");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/files.ts": [
        `export const Write = { watch: [], observe: () => "next" };`,
        `export const Collect = {`,
        `  watch: ["form:scans"],`,
        `  observe: (d: any) => d.get("form:scans")?.status === "answered" ? "done" : undefined,`,
        `};`,
        ``,
      ].join("\n"),
    },
  );
}

/** Two byte arrays are the same bytes (vitest's deep equality is slow on megabytes). */
const same = (a: Uint8Array | undefined, b: Uint8Array | undefined) =>
  !!a && !!b && Buffer.from(a).equals(Buffer.from(b));

const address = { instance: "root", state: "Collect", key: "scans" };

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
  await until(() => data.list().length === 1);
  return { ...env, history: h, run, data };
}

/** The run once its scans (a.txt, and big.bin when `size`) are uploaded and it has finished. */
async function finished(size?: number) {
  const env = await setup();
  const { engine, data, run } = env;
  const files = [
    await engine.uploadFile(
      { run: "r1", address, field: "files", name: "a.txt", type: "text/plain", size: 10 },
      chunks("hello ", "scan"),
      user,
    ),
  ];
  const big = size === undefined ? undefined : new Uint8Array(size).map((_, i) => (i * 7) & 0xff);
  if (big) {
    const bytes = big;
    async function* parts() {
      for (let i = 0; i < bytes.length; i += 65536) yield bytes.subarray(i, i + 65536);
    }
    const type = "application/octet-stream";
    files.push(
      await engine.uploadFile(
        { run: "r1", address, field: "files", name: "big.bin", type, size: big.length },
        parts(),
        user,
      ),
    );
  }
  await data.answer(address, { action: "accept", value: { files } }, user);
  await run.finished;
  return { ...env, big };
}

describe("folder archives", () => {
  it.each(["zip", "tar.gz"] as const)("an instance whole, as %s", async (format) => {
    const { history } = await finished();
    const opened = await history.openArchive("r1", "run:root", { actor: user, format });
    expect(opened.archive).toEqual({
      uri: "run:root",
      name: `r1-root.${format}`,
      type: format === "zip" ? "application/zip" : "application/gzip",
      format,
    });
    expect(await readArchiveText(format, opened.content)).toEqual({
      "root/data/doc.md": "v2",
      "root/data/notes/a.md": "note a",
      "root/data/report.md": "the report",
      "root/inputs/scans/a.txt": "hello scan",
    });
  });

  it("a folder of an instance's data, its paths from the folder named", async () => {
    const { history } = await finished();
    const data = await history.openArchive("r1", "run:root/data", { actor: user, format: "zip" });
    expect(Object.keys(await readArchiveText("zip", data.content))).toEqual([
      "data/doc.md",
      "data/notes/a.md",
      "data/report.md",
    ]);
    const notes = await history.openArchive("r1", "run:root/data/notes", {
      actor: user,
      format: "tar.gz",
    });
    expect(notes.archive.name).toBe("r1-root-data-notes.tar.gz");
    expect(await readArchiveText("tar.gz", notes.content)).toEqual({ "notes/a.md": "note a" });
  });

  it("a folder as it was at a history entry, with ?at=", async () => {
    const { history } = await finished();
    const writes = [];
    for await (const e of history.entries("r1", "root"))
      if (e.type === "write" && e.path === "notes/a.md") writes.push(e);
    const at = writes[0].stamp;
    const opened = await history.openArchive("r1", `run:root?at=${at}`, {
      actor: user,
      format: "zip",
    });
    expect(opened.archive.uri).toBe(`run:root?at=${at}`);
    expect(opened.archive.name).toBe(`r1-root-${at}.zip`);
    // doc.md as Write left it; no report and no scans yet.
    expect(await readArchiveText("zip", opened.content)).toEqual({
      "root/data/doc.md": "v1",
      "root/data/notes/a.md": "note a",
    });
  });

  it.each(["zip", "tar.gz"] as const)(
    "a file above 1 MiB (an LFS file) is streamed into a %s archive, never read whole",
    async (format) => {
      const size = 3 * 1024 * 1024 + 5;
      const { history, runStore, big } = await finished(size);
      // Record the largest chunk each read of the big file gives, in the run folder or its object.
      const files = runStore.files;
      const read = files.read.bind(files);
      let largest = 0;
      files.read = (path, options) => {
        const it = read(path, options);
        if (!path.endsWith("/big.bin") && !path.includes("/lfs/objects/")) return it;
        return (async function* () {
          for await (const b of it) {
            largest = Math.max(largest, b.length);
            yield b;
          }
        })();
      };
      try {
        const opened = await history.openArchive("r1", "run:root/inputs", { actor: user, format });
        let chunk = 0;
        const content = (async function* () {
          for await (const b of opened.content) {
            chunk = Math.max(chunk, b.length);
            yield b;
          }
        })();
        const got = await readArchive(format, content);
        expect(same(got.get("inputs/scans/big.bin"), big)).toBe(true);
        expect(largest).toBeLessThan(size);
        expect(chunk).toBeLessThan(size);
      } finally {
        files.read = read;
      }
      // At a stamp the file comes from the commit, its LFS object streamed.
      const entries = [];
      for await (const e of history.entries("r1", "root")) entries.push(e);
      const at = entries[entries.length - 1].stamp;
      const opened = await history.openArchive("r1", `run:root/inputs?at=${at}`, {
        actor: user,
        format,
      });
      const atStamp = await readArchive(format, opened.content);
      expect(same(atStamp.get("inputs/scans/big.bin"), big)).toBe(true);
    },
  );

  it.each([
    ["a file URI", "run:root/data/doc.md", "not-found"],
    ["the instance's log", "run:root/log", "invalid"],
    ["a URI leaving the run", "run:root/data/..", "invalid"],
    ["a folder that is not there", "run:root/data/none", "not-found"],
    ["an instance that is not there", "run:root.9", "not-found"],
  ])("refuses %s", async (_name, uri, code) => {
    const { history } = await finished();
    expect(await refused(history.openArchive("r1", uri, { actor: user, format: "zip" }))).toBe(
      code,
    );
  });

  it("refuses a format it does not write", async () => {
    const { history } = await finished();
    const format = "rar" as "zip";
    expect(await refused(history.openArchive("r1", "run:root", { actor: user, format }))).toBe(
      "invalid",
    );
  });

  it("needs run.read", async () => {
    const { history } = await finished();
    expect(
      await refused(history.openArchive("r1", "run:root", { actor: stranger, format: "zip" })),
    ).toBe("not-readable");
  });
});
