// Restart from here across objects, and a file the run removed after its last commit
// (statewalker/statewalker-fsm#498). The copy of the original in the alternative's object checks
// out the copy's head commit, so a file that commit holds and the run removed since comes back in
// the copy's folder. These tests pin that no restart reads it: a restart at a stamp reads the
// commit at or before it and the log after it, never the copy's folder, so the alternative (its
// folder, its views, its later commits) is the one an in-process restart makes. The first test
// pins the scenario itself (the copy does hold the file), so the second one reads a real case.
// The copy's format names no removed file: that is left as it is while nothing reads it (#498).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { alice, apiSetup, until } from "../../src/conformance/api-scenarios.ts";
import { chartLibrary } from "../../src/conformance/control-scenarios.ts";
import {
  CI_SCALE,
  dataPath,
  filesRunStore,
  type RunFiles,
  type RunStore,
  runFolder,
} from "../../src/core/index.ts";
import type { EngineApi } from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const vcs = webrunVcs({ reflog: false });
/** The removed file, in the root instance's data, by path in the run folder. */
const GONE = dataPath("root", "gone.txt");

/**
 * Write writes `gone.txt` and asks for a run commit when it is left; Remove removes it (a logged
 * write without content, no commit); Hold waits until the variable `go` is set.
 */
function goneLibrary() {
  const observe = (state: string, watch: string[], body: string) =>
    [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `export const ${state} = observe({ watch: ${JSON.stringify(watch)} }, (d) => ${body});`,
      ``,
    ].join("\n");
  return chartLibrary(
    "Gone",
    {
      transitions: [
        ["", "*", "Write"],
        ["Write", "next", "Remove"],
        ["Remove", "next", "Hold"],
        ["Hold", "done", ""],
      ],
      states: [
        {
          key: "Write",
          commit: "on-exit",
          outputs: { files: [{ path: "gone.txt", description: "Written, then removed." }] },
          events: { next: "Written." },
        },
        {
          key: "Remove",
          outputs: { files: [{ path: "gone.txt", description: "Removed." }] },
          events: { next: "Removed." },
        },
        { key: "Hold", events: { done: "Released." } },
      ],
    },
    {
      "handlers/main/gone.ts": [
        `export async function Write(ctx: any) { await ctx.files.write("gone.txt", "here\\n"); }`,
        `export async function Remove(ctx: any) { await ctx.files.remove("gone.txt"); }`,
        ``,
      ].join("\n"),
      "triggers/write.ts": observe(
        "Write",
        ["file:/gone.txt"],
        `d.get("file:/gone.txt") ? "next" : undefined`,
      ),
      "triggers/remove.ts": observe(
        "Remove",
        ["file:/gone.txt"],
        `d.get("file:/gone.txt") ? undefined : "next"`,
      ),
      "triggers/hold.ts": observe("Hold", ["var:go"], `d.get("var:go") ? "done" : undefined`),
    },
  );
}

async function textOf(content: AsyncIterable<Uint8Array>) {
  const parts: Uint8Array[] = [];
  for await (const part of content) parts.push(part);
  return Buffer.concat(parts).toString("utf8");
}

/** The data files of `run`'s folder, by path in it, with their text. */
async function dataFiles(files: RunFiles, run: string) {
  const dir = runFolder(run);
  const out: Record<string, string> = {};
  for await (const file of files.list(dir, { recursive: true })) {
    const path = file.path.slice(dir.length + 1);
    if (file.kind !== "file" || path.startsWith(".git") || !path.includes("/data/")) continue;
    out[path] = await textOf(files.read(file.path));
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

/** The data paths of a commit's tree, of the repository of `run`'s folder (its head's default). */
async function committedData(files: RunFiles, run: string, commit?: string) {
  const repo = await vcs.read(files, runFolder(run));
  const at = commit ?? (await repo?.head());
  if (!repo || !at) throw new Error(`${run} has no commit`);
  const out: string[] = [];
  const walk = async (path: string) => {
    for (const name of await repo.list(at, path)) {
      const full = path ? `${path}/${name}` : name;
      if (await repo.treeId(at, full)) await walk(full);
      else if (full.includes("/data/")) out.push(full);
    }
  };
  await walk("");
  return out.sort();
}

/**
 * Gone's `r1`, holding in Hold: `gone.txt` written and committed (Write's exit), then removed
 * without a commit. The stamps of its steps: `committed` (Write left, the head commit), `last`
 * (Remove left, after the removal). `federated`: each run in an object (a store) of its own, so
 * Restart from here copies the original.
 */
async function removedAfterCommit(federated: boolean) {
  const stores: RunStore[] = [];
  const host = {
    bundler: nodeBundler(),
    runStore: () => {
      const store = filesRunStore(new MemFilesApi());
      stores.push(store);
      return store;
    },
    scale: CI_SCALE,
    federated,
  };
  const directory = filesRunStore(new MemFilesApi());
  const { api, bundles } = await apiSetup(host, goneLibrary(), undefined, { runStore: directory });
  /** The store of `run`'s object (the one store, in process). */
  const storeOf = async (run: string) => {
    for (const store of federated ? stores : [directory]) {
      if (await store.files.exists(runFolder(run))) return store.files;
    }
    throw new Error(`no store holds ${run}`);
  };
  await api.publish(alice, bundles);
  await api.start(alice, { process: "Gone", runId: "r1" });
  await until(
    async () => ((await api.instances(alice, "r1"))[0]?.machine.path ?? []).includes("Hold"),
    "r1 in Hold",
  );
  const entries = (await api.history(alice, "r1")).entries;
  const steps = entries.filter((e) => e.type === "step");
  return {
    api,
    storeOf,
    entries,
    committed: steps[1].stamp,
    last: steps[steps.length - 1].stamp,
  };
}

/** An alternative as a debugger and the run store see it: before it goes on, and at its end. */
async function alternativeOf(api: EngineApi, files: RunFiles, alt: string) {
  const [root] = await api.instances(alice, alt);
  const before = {
    path: root.machine.path,
    variables: root.variables,
    folder: await dataFiles(files, alt),
    listed: await api.files(alice, alt, "root"),
    committed: await committedData(files, alt),
  };
  // On to its end: its last commit.
  await api.edit(alice, alt, { variables: { set: { go: true } } });
  await api.continue(alice, alt);
  await until(async () => (await api.run(alice, alt)).status !== "running", `the end of ${alt}`);
  return {
    before,
    end: { folder: await dataFiles(files, alt), committed: await committedData(files, alt) },
  };
}

describe("Restart from here across objects: a file removed after the original's last commit", () => {
  it("comes back in the original's copy: its head commit holds it (the ticket's repro)", async () => {
    const s = await removedAfterCommit(true);
    const original = await s.storeOf("r1");
    // Removed after the head commit: logged, gone from the folder, still in the commit.
    const removal = s.entries.find(
      (e) => e.type === "write" && e.path === "gone.txt" && e.stamp > s.committed,
    );
    expect(removal && removal.stamp < s.last).toBe(true);
    expect(await committedData(original, "r1")).toContain(GONE);
    expect(await original.exists(`${runFolder("r1")}/${GONE}`)).toBe(false);
    await s.api.restartFrom(alice, "r1", { at: s.last, runId: "r1-alt", paused: true });
    // The copy beside the alternative holds it again.
    const there = await s.storeOf("r1-alt");
    expect(await there.exists(`${runFolder("r1")}/${GONE}`)).toBe(true);
  });

  it("is never read by a restart: the alternative is the one an in-process restart makes", async () => {
    const local = await removedAfterCommit(false);
    const across = await removedAfterCommit(true);
    for (const at of ["last", "committed"] as const) {
      const alt = `alt-${at}`;
      await local.api.restartFrom(alice, "r1", { at: local[at], runId: alt, paused: true });
      await across.api.restartFrom(alice, "r1", { at: across[at], runId: alt, paused: true });
      const inProcess = await alternativeOf(local.api, await local.storeOf(alt), alt);
      const fromCopy = await alternativeOf(across.api, await across.storeOf(alt), alt);
      expect(fromCopy, at).toEqual(inProcess);
      if (at === "last") {
        // After the removal: in no file, view or commit of the alternative.
        expect(JSON.stringify(inProcess)).not.toContain("gone.txt");
      }
    }
  });
});
