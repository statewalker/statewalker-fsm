// A run's repository: run.json, instance snapshots, run commits, the run index.
import { readText } from "@statewalker/webrun-files";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { type ManualClock, runFolder } from "../../src/core/index.ts";
import {
  createHistory,
  type History,
  LAYOUT_VERSION,
  UnknownLayoutError,
} from "../../src/history/index.ts";
import { engineFor, library, loopLibrary, T0, user } from "../helpers.ts";

const decoder = new TextDecoder();
const openPolicy = { can: () => true, hasRole: () => true };

/** `Write` writes `out.txt` on its visits 1 and 3; `Spin` loops 4 times; then ends. */
function writerLibrary() {
  return library(
    [
      {
        key: "Work",
        events: { again: "Once more.", stop: "Enough." },
        // Not checked (required: false): no outputs baseline enters the log.
        outputs: { variables: [{ name: "count", required: false }] },
      },
    ],
    [
      ["", "*", "Work"],
      ["Work", "again", "Work"],
      ["Work", "stop", ""],
    ],
    {
      "handlers/main/work.ts": [
        `export async function Work(ctx: any) {`,
        `  ctx.variables.count = ctx.visit;`,
        `  if (ctx.visit === 1 || ctx.visit === 3) await ctx.files.write("out.txt", "visit " + ctx.visit);`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/work.ts": `export const Work = { watch: [], observe: (d: any) => (d.get("state:visit") < 5 ? "again" : "stop") };\n`,
    },
  );
}

/** Names the entries of the root instance at `stamps`: `start`, `step <n>`, `write`, `end`. */
async function labels(history: History, stamps: string[]) {
  const names = new Map<string, string>();
  for await (const e of history.entries("r1", "root")) {
    names.set(e.stamp, e.type === "step" ? `step ${e.step}` : e.type);
  }
  return stamps.map((s) => names.get(s) ?? s);
}

async function setup(options: { logTimeout?: number } = {}) {
  let history: History | undefined;
  const env = await engineFor(writerLibrary(), {
    policy: openPolicy,
    extensions: (runStore) => {
      history = createHistory(runStore, { vcs: webrunVcs(), ...options });
      return [history.extension];
    },
  });
  const commits: { stamp: string; id: string }[] = [];
  env.engine.bus.on("run.committed", (c) => {
    commits.push({ stamp: c.stamp, id: c.commit });
  });
  return { ...env, history: history as History, commits };
}

describe("the run repository", () => {
  it("holds run.json, the root's snapshot, log and data, committed on main", async () => {
    const { engine, hash, history, runStore } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    const repo = await webrunVcs().open(runStore.files, runFolder("r1"));
    const head = (await repo.head()) as string;
    const runJson = JSON.parse(decoder.decode(await repo.read(head, "run.json")));
    expect(runJson).toMatchObject({
      layout: LAYOUT_VERSION,
      run: "r1",
      process: "P",
      hash,
      pinned: [hash],
      owner: user,
      status: "completed",
      startedAt: T0,
    });
    expect(await repo.list(head, "instances/root")).toEqual(["data", "log", "snapshot.json"]);
    const snapshot = JSON.parse(
      decoder.decode(await repo.read(head, "instances/root/snapshot.json")),
    );
    // Layout 2 (statewalker-fsm#243): the snapshot holds no `instance`, its folder names it.
    expect(snapshot.instance).toBeUndefined();
    expect(snapshot).toMatchObject({
      status: "completed",
      visits: { P: 1, Work: 5 },
      variables: { count: 5 },
      step: 5,
    });
    expect(decoder.decode(await repo.read(head, "instances/root/data/out.txt"))).toBe("visit 3");
    expect(runJson.stamp).toBe(snapshot.stamp);
    const all = [];
    for await (const e of history.entries("r1", "root")) all.push(e);
    expect(runJson.stamp).toBe(all[all.length - 1].stamp);
  });

  it("commits at start and at the end: data writes leave working checkpoints", async () => {
    const { engine, hash, commits, history } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    // Visits 1 and 3 of Work write; their steps are checkpoints, not commits (decision 13).
    expect(
      await labels(
        history,
        commits.map((c) => c.stamp),
      ),
    ).toEqual(["start", "end"]);
  });

  it("commits at the next step once the log timeout passed", async () => {
    let history: History | undefined;
    const env = await engineFor(loopLibrary(), {
      extensions: (runStore) => {
        history = createHistory(runStore, { vcs: webrunVcs(), logTimeout: 1000 });
        return [history.extension];
      },
    });
    const commits: string[] = [];
    env.engine.bus.on("run.committed", (c) => {
      commits.push(c.stamp);
    });
    env.engine.bus.on("step", (s) => {
      if (s.step === 1) (env.clock as ManualClock).advance(2000);
    });
    const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    await run.finished;
    expect(await labels(history as History, commits)).toEqual(["start", "step 2", "end"]);
  });

  it("closes the log chunks at each commit", async () => {
    const { engine, hash, runStore, history } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    const chunks: string[] = [];
    for await (const f of runStore.files.list(`${runFolder("r1")}/instances/root/log`)) {
      chunks.push(f.name.replace(/\.jsonl$/, ""));
    }
    expect(await labels(history, chunks.sort())).toEqual(["start", "step 0"]);
  });

  it("refuses a run repository of an unknown layout", async () => {
    const { engine, hash, history, runStore } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    const path = `${runFolder("r1")}/run.json`;
    const runJson = JSON.parse(await readText(runStore.files as never, path));
    await runStore.files.write(path, [
      new TextEncoder().encode(JSON.stringify({ ...runJson, layout: 99 })),
    ]);
    const repo = await webrunVcs().open(runStore.files, runFolder("r1"));
    await repo.commit({ paths: ["run.json"], message: "a later layout", time: T0 });
    await expect(history.restore("r1")).rejects.toBeInstanceOf(UnknownLayoutError);
  });
});

describe("the run index", () => {
  it("lists runs by status, pinned closure and owner", async () => {
    const { engine, hash, history } = await setup();
    const other = { kind: "person" as const, id: "other" };
    const done = await engine.start({ process: hash, actor: user, runId: "a" });
    await done.finished;
    const held = await engine.start({ process: hash, actor: other, runId: "b" });
    held.control.hold();
    const ids = async (query: Parameters<History["runs"]>[0]) =>
      (await history.runs(query)).map((r) => r.run).sort();
    expect(await ids({})).toEqual(["a", "b"]);
    expect(await ids({ status: "completed" })).toEqual(["a"]);
    expect(await ids({ status: "running" })).toEqual(["b"]);
    expect(await ids({ owner: other })).toEqual(["b"]);
    expect(await ids({ pinned: hash })).toEqual(["a", "b"]);
    expect(await ids({ pinned: "nope" })).toEqual([]);
    const [a] = await history.runs({ status: "completed" });
    expect(a).toMatchObject({ run: "a", process: "P", hash, owner: user, startedAt: T0 });
    held.control.release();
    await held.finished;
  });
});
