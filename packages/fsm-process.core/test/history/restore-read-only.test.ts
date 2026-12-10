// statewalker/statewalker-fsm#125: reading an ended run (restore, entries, files) writes nothing
// to its run store, so a restore works on a read-only store and never races the store's removal.
import { createHash } from "node:crypto";
import { mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import { afterEach, describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { filesRunStore, type RunFiles } from "../../src/core/index.ts";
import { createHistory } from "../../src/history/index.ts";
import { engineFor, library, user } from "../helpers.ts";

function workLibrary() {
  return library(
    [
      {
        key: "Work",
        events: { again: "Once more.", next: "Enough." },
        outputs: { variables: [{ name: "count" }], files: [{ path: "out.txt" }] },
      },
    ],
    [
      ["", "*", "Work"],
      ["Work", "again", "Work"],
      ["Work", "next", ""],
    ],
    {
      "handlers/main/work.ts": [
        `export async function Work(ctx: any) {`,
        `  ctx.variables.count = ctx.visit;`,
        `  await ctx.files.write("out.txt", "visit " + ctx.visit);`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/work.ts": `export const Work = { watch: [], observe: (d: any) => (d.get("state:visit") < 3 ? "again" : "next") };\n`,
    },
  );
}

/** Every file and folder below `dir`: its kind, size, mtime and content hash. */
async function tree(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const walk = async (rel: string) => {
    for (const entry of await readdir(join(dir, rel), { withFileTypes: true })) {
      const path = rel ? `${rel}/${entry.name}` : entry.name;
      const full = join(dir, path);
      const s = await stat(full);
      if (entry.isDirectory()) {
        out[`${path}/`] = `dir ${s.mtimeMs}`;
        await walk(path);
      } else {
        const hash = createHash("sha1")
          .update(await readFile(full))
          .digest("hex");
        out[path] = `${s.size} ${s.mtimeMs} ${hash}`;
      }
    }
  };
  await walk("");
  return out;
}

/** `files` refusing every write: what a read-only store does. */
function readOnly(files: RunFiles): { files: RunFiles; writes: string[] } {
  const writes: string[] = [];
  const refuse = (op: string) => (path: string) => {
    writes.push(`${op} ${path}`);
    throw new Error(`read-only store: ${op} ${path}`);
  };
  const wrapped = Object.assign(Object.create(files), {
    write: refuse("write"),
    mkdir: refuse("mkdir"),
    remove: refuse("remove"),
    move: refuse("move"),
    copy: refuse("copy"),
    createExclusive: refuse("createExclusive"),
  }) as RunFiles;
  return { files: wrapped, writes };
}

describe("reading an ended run writes nothing (statewalker-fsm#125)", () => {
  let dir: string | undefined;
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  /** A Node run store holding the ended run r1. */
  async function endedRun() {
    dir = await mkdtemp(join(tmpdir(), "fsm-read-"));
    const files = new NodeFilesApi({ rootDir: dir });
    const env = await engineFor(workLibrary(), {
      runStore: filesRunStore(files),
      extensions: (store) => [createHistory(store, { vcs: webrunVcs() }).extension],
    });
    const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    expect(await run.finished).toMatchObject({ status: "completed" });
    return { dir, files };
  }

  it("a restore, its entries and its files leave the run folder unchanged", async () => {
    const { dir } = await endedRun();
    const before = await tree(dir);
    const history = createHistory(filesRunStore(new NodeFilesApi({ rootDir: dir })), {
      vcs: webrunVcs(),
    });
    const state = await history.restore("r1");
    expect(state.run.status).toBe("completed");
    expect(await state.read("root", "out.txt")).toBe("visit 3");
    const stamps: string[] = [];
    for await (const entry of history.entries("r1", "root")) stamps.push(entry.stamp);
    for (const stamp of stamps) await history.restore("r1", stamp);
    expect(await tree(dir)).toEqual(before);
  });

  it("a restore works on a read-only store", async () => {
    const { files } = await endedRun();
    const ro = readOnly(files);
    const history = createHistory(filesRunStore(ro.files), { vcs: webrunVcs() });
    const state = await history.restore("r1");
    expect(state.run.status).toBe("completed");
    expect(await state.read("root", "out.txt")).toBe("visit 3");
    expect(ro.writes).toEqual([]);
  });

  it("opening a folder with no repository for reading creates none", async () => {
    const { dir, files } = await endedRun();
    const before = await tree(dir);
    const history = createHistory(filesRunStore(files), { vcs: webrunVcs() });
    await expect(history.restore("missing")).rejects.toThrow();
    expect(await tree(dir)).toEqual(before);
  });
});
