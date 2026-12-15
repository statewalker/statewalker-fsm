// Restore and replay: a run restored at any stamp is the run as it was then; a stopped run
// resumes from its repository and its history goes on as if it had never stopped.
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import { afterEach, describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import {
  type Engine,
  filesRunStore,
  manualClock,
  type RunStore,
  runFolder,
} from "../../src/core/index.ts";
import {
  createHistory,
  type History,
  type HistoryEntry,
  LAYOUT_VERSION,
} from "../../src/history/index.ts";
import { engineFor, library, T0, until, user } from "../helpers.ts";

/**
 * Work loops five times: it counts, keeps a random number and the time, writes `out.txt` on odd
 * visits and removes it on visit 4; then Check branches on the count and the run ends.
 */
function workLibrary() {
  return library(
    [
      {
        key: "Work",
        events: { again: "Once more.", next: "Enough." },
        // Not checked (required: false): no outputs baseline enters the history.
        outputs: { variables: [{ name: "count", required: false }] },
      },
      { key: "Check", events: { ok: "Fine.", odd: "Odd." } },
      { key: "Odd", events: { done: "Done." } },
    ],
    [
      ["", "*", "Work"],
      ["Work", "again", "Work"],
      ["Work", "next", "Check"],
      ["Check", "ok", ""],
      ["Check", "odd", "Odd"],
      ["Odd", "done", ""],
    ],
    {
      "handlers/main/work.ts": [
        `export async function Work(ctx: any) {`,
        `  ctx.variables.count = ctx.visit;`,
        `  ctx.variables.random = Math.random();`,
        `  if (ctx.visit % 2) await ctx.files.write("out.txt", "visit " + ctx.visit);`,
        `  if (ctx.visit === 4) await ctx.files.remove("out.txt");`,
        `  ctx.variables.at = ctx.now();`,
        `  if (ctx.visit === 2) delete ctx.variables.random;`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/work.ts": [
        `export const Work = { watch: [], observe: (d: any) => (d.get("state:visit") < 5 ? "again" : "next") };`,
        `export const Check = { watch: ["var:count"], observe: (d: any) => (d.get("var:count") % 2 ? "odd" : "ok") };`,
        `export const Odd = { watch: [], observe: () => "done" };`,
        ``,
      ].join("\n"),
    },
  );
}

type Observed = {
  path: string[];
  visits: Record<string, number>;
  variables: Record<string, unknown>;
  status: string;
  out: string | undefined;
};

/** An engine with history over `runStore`; `observe` records the live run after every entry. */
async function setup(runStore?: RunStore) {
  let history: History | undefined;
  const env = await engineFor(workLibrary(), {
    runStore,
    extensions: (store) => {
      history = createHistory(store, { vcs: webrunVcs() });
      return [history.extension];
    },
  });
  /** The history of the engine `make()` made last. */
  const latest = () => history as History;
  return { ...env, history: history as History, latest };
}

async function readOut(runStore: RunStore, run: string) {
  const path = `${runFolder(run)}/instances/root/data/out.txt`;
  if (!(await runStore.files.exists(path))) return undefined;
  let text = "";
  for await (const bytes of runStore.files.read(path)) text += new TextDecoder().decode(bytes);
  return text;
}

/** Records the live run after each entry the history writes (it listens first). */
function observe(engine: Engine, runStore: RunStore, run: string) {
  const observed: Observed[] = [];
  let last: Observed | undefined;
  const take = async () => {
    const snapshot = engine.snapshot(run)?.[0];
    const now = snapshot
      ? {
          path: snapshot.machine.path,
          visits: snapshot.visits,
          variables: snapshot.variables,
          status: snapshot.status,
        }
      : { ...(last as Observed), path: [], status: "ended" };
    last = { ...now, out: await readOut(runStore, run) };
    observed.push(last);
  };
  engine.bus.on("instance.started", take);
  engine.bus.on("step", take);
  engine.bus.on("data.written", take);
  engine.bus.on("instance.ended", take);
  return observed;
}

async function allEntries(history: History, run: string) {
  const entries: HistoryEntry[] = [];
  for await (const entry of history.entries(run, "root")) entries.push(entry);
  return entries;
}

describe("restore", () => {
  it("gives the run as it was at every stamp: path, visits, variables, files", async () => {
    const { engine, hash, history, runStore } = await setup();
    const observed = observe(engine, runStore, "r1");
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    const entries = await allEntries(history, "r1");
    expect(entries.length).toBe(observed.length);
    expect(entries.filter((e) => e.type === "write").length).toBe(4);

    for (const [i, entry] of entries.entries()) {
      const state = await history.restore("r1", entry.stamp);
      const root = state.instances[0];
      const live = observed[i];
      const at = `${i}: ${entry.type} ${entry.stamp}`;
      expect(state.stamp, at).toBe(entry.stamp);
      expect(root.variables, at).toEqual(live.variables);
      expect(root.visits, at).toEqual(live.visits);
      expect(await state.read("root", "out.txt"), at).toBe(live.out);
      if (entry.type === "end") {
        expect(root.status, at).toBe("completed");
        expect(root.machine.path, at).toEqual([]);
      } else {
        expect(root.machine.path, at).toEqual(live.path);
        expect(root.status, at).toBe("running");
      }
    }
    expect((await history.restore("r1")).run.status).toBe("completed");
  });

  it("feeds back recorded values: a restore under another clock gives the recorded time", async () => {
    const { engine, hash, history, runStore } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    const later = createHistory(runStore, { vcs: webrunVcs() });
    const clock = manualClock(T0 + 365 * 86400_000);
    expect(clock.now()).not.toBe(T0);
    const state = await later.restore("r1");
    expect(state.instances[0].variables.at).toBe(T0);
    expect(state.instances[0].variables.random).toBe(
      (await history.restore("r1")).instances[0].variables.random,
    );
  });
});

describe("resume", () => {
  it("a run stopped mid-way resumes from its repository and ends as an unstopped run does", async () => {
    const reference = await setup();
    const whole = await reference.engine.start({
      process: reference.hash,
      actor: user,
      runId: "r1",
    });
    await whole.finished;
    const expected = (await allEntries(reference.history, "r1"))
      .filter((e) => e.type === "step")
      .map((e) => e.type === "step" && [e.step, e.event, e.from, e.to, e.visits]);

    const first = await setup();
    const run = await first.engine.start({ process: first.hash, actor: user, runId: "r1" });
    run.control.hold();
    for (let i = 0; i < 2; i++) {
      await until(() => run.control.held.length === 1);
      await run.control.step();
    }
    await until(() => first.steps.length === 2 && run.control.held.length === 1);
    // The first engine stops here: its held proposal is never committed.

    first.make();
    const history = first.latest();
    const resumed = await history.resume("r1");
    expect(resumed.activePath()).toEqual(["P", "Work"]);
    expect(await resumed.finished).toEqual({ status: "completed", event: "done" });

    const entries = await allEntries(history, "r1");
    expect(
      entries
        .filter((e) => e.type === "step")
        .map((e) => e.type === "step" && [e.step, e.event, e.from, e.to, e.visits]),
    ).toEqual(expected);
    const stamps = entries.map((e) => e.stamp);
    expect([...stamps].sort()).toEqual(stamps);
    expect(new Set(stamps).size).toBe(stamps.length);
    const end = await history.restore("r1");
    expect(end.run.status).toBe("completed");
    expect(end.instances[0].visits).toEqual({ P: 1, Work: 5, Check: 1, Odd: 1 });
    expect(await history.runs({ status: "completed" })).toMatchObject([{ run: "r1" }]);
  });

  it("refuses to resume a run that ended", async () => {
    const { engine, hash, history } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    await expect(history.resume("r1")).rejects.toThrow(/ended/);
  });
});

describe("on Node, checked by native git", () => {
  let dir: string | undefined;
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("the run repository passes git fsck --strict and its git log is the run's commits", async () => {
    dir = await mkdtemp(join(tmpdir(), "fsm-run-"));
    const runStore = filesRunStore(new NodeFilesApi({ rootDir: dir }));
    const { engine, hash } = await setup(runStore);
    const commits: string[] = [];
    engine.bus.on("run.committed", (c) => {
      commits.push(c.commit);
    });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await run.finished;
    const git = (...args: string[]) =>
      spawnSync("git", args, {
        cwd: join(dir as string, "runs/r1"),
        encoding: "utf8",
        env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
      });
    const fsck = git("fsck", "--strict");
    expect(fsck.stderr).toBe("");
    expect(fsck.status).toBe(0);
    expect(git("log", "--format=%H", "main").stdout.trim().split("\n")).toEqual(
      [...commits].reverse(),
    );
    const runJson = JSON.parse(git("show", "main:run.json").stdout);
    expect(runJson).toMatchObject({ layout: LAYOUT_VERSION, run: "r1", status: "completed" });
  });
});
