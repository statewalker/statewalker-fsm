// The working checkpoint (statewalker-root#692): every leaf entry appends to the log, then writes
// the working snapshot.json of each changed instance, then run.json, uncommitted. Restore and
// resume prefer it over the head commit; git commits happen only on logTimeout, at start, at the
// end, cancel, terminate or edit, and where a committed file is referenced.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import {
  type Engine,
  filesRunStore,
  type ManualClock,
  type RunStore,
  runFolder,
} from "../../src/core/index.ts";
import { createEngineApi } from "../../src/debug/index.ts";
import { createHistory, type History } from "../../src/history/index.ts";
import { engineFor, library, user } from "../helpers.ts";

const decoder = new TextDecoder();
const encoder = new TextEncoder();

/**
 * `Work` counts its visits, writes `out.txt` on visit 2, and loops until `limit`; then `Ask` asks
 * for an approval and ends with it.
 */
function askLibrary() {
  return library(
    [
      {
        key: "Work",
        events: { again: "Once more.", next: "Enough." },
        // Not checked (required: false): no outputs baseline enters the history.
        outputs: { variables: [{ name: "count", required: false }] },
      },
      {
        key: "Ask",
        events: { done: "Approved." },
        outputs: { variables: [{ name: "ok", required: false }] },
        asks: { ok: { kind: "approval", message: "Approve?" } },
      },
    ],
    [
      ["", "*", "Work"],
      ["Work", "again", "Work"],
      ["Work", "next", "Ask"],
      ["Ask", "done", ""],
    ],
    {
      "handlers/main/p.ts": [
        `export async function Work(ctx: any) {`,
        `  ctx.variables.count = ctx.visit;`,
        `  if (ctx.visit === 2) await ctx.files.write("out.txt", "visit " + ctx.visit);`,
        `}`,
        `export function Ask(ctx: any) {`,
        `  ctx.form("ok");`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/p.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Work = observe({ watch: ["var:limit"] }, (d) =>`,
        `  (d.get("state:visit") as number) < ((d.get("var:limit") as number) ?? 5) ? "again" : "next",`,
        `);`,
        `export const Ask = observe({ watch: ["form:ok"] }, (d) => {`,
        `  const r: any = d.get("form:ok");`,
        `  if (r?.status !== "answered") return undefined;`,
        `  return { event: "done", assign: { ok: r.answer.value.decision } };`,
        `});`,
        ``,
      ].join("\n"),
    },
  );
}

/** A run store that counts the writes of each path. */
function counted(store: RunStore) {
  const writes = new Map<string, number>();
  const files = store.files;
  const write: typeof files.write = (path, content) => {
    writes.set(path, (writes.get(path) ?? 0) + 1);
    return files.write(path, content);
  };
  const wrapped = Object.assign(Object.create(files), { write }) as typeof files;
  return { store: { ...store, files: wrapped } as RunStore, writes };
}

/** A run store that counts the bytes read. */
function readCounted(store: RunStore) {
  const read = { bytes: 0 };
  const files = store.files;
  const wrapped = Object.assign(Object.create(files), {
    read: (path: string, options?: { start?: number; length?: number }) =>
      (async function* () {
        for await (const bytes of files.read(path, options)) {
          read.bytes += bytes.length;
          yield bytes;
        }
      })(),
  }) as typeof files;
  return { store: { ...store, files: wrapped } as RunStore, read };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
async function until(cond: () => boolean) {
  for (let i = 0; i < 2000 && !cond(); i++) await tick();
  if (!cond()) throw new Error("timed out");
}

async function setup(
  options: { logTimeout?: number; commitEntries?: number; runStore?: RunStore } = {},
) {
  const runStore = options.runStore ?? filesRunStore(new MemFilesApi());
  let history: History | undefined;
  const env = await engineFor(askLibrary(), {
    runStore,
    extensions: (store) => {
      history = createHistory(store, { vcs: webrunVcs({ reflog: false }), ...options });
      return [history.extension];
    },
  });
  const commits: string[] = [];
  env.engine.bus.on("run.committed", (c) => {
    commits.push(c.stamp);
  });
  /** Another engine and history over the same store, clock and bundles: a host after a crash. */
  const another = () => {
    let next: History | undefined;
    const made = engineFor(askLibrary(), {
      runStore,
      clock: env.clock,
      extensions: (store) => {
        next = createHistory(store, { vcs: webrunVcs({ reflog: false }), ...options });
        return [next.extension];
      },
    });
    return made.then((m) => ({ engine: m.engine, history: next as History }));
  };
  return { ...env, history: history as History, commits, another };
}

/**
 * Starts r1 paused and commits `steps + 1` held proposals: the run then rests in Work's visit
 * `steps + 2`, its proposal held. (A trigger is evaluated once its visit's handlers finished, so
 * the run starts paused: a hold set after the start could come before the first proposal or
 * after it.)
 */
async function heldAt(engine: Engine, hash: string, steps: number, limit = 5) {
  const run = await engine.start({
    process: hash,
    actor: user,
    runId: "r1",
    parameters: { limit },
    paused: true,
  });
  for (let i = 0; i < steps + 1; i++) {
    await until(() => run.control.held.length === 1);
    await run.control.step();
  }
  await until(() => run.control.held.length === 1);
  return run;
}

async function readJson(store: RunStore, path: string) {
  let text = "";
  for await (const bytes of store.files.read(path)) text += decoder.decode(bytes);
  return JSON.parse(text);
}

async function labelsOf(history: History, stamps: string[]) {
  const names = new Map<string, string>();
  for await (const e of history.entries("r1", "root")) {
    names.set(e.stamp, e.type === "step" ? `step ${e.step}` : e.type);
  }
  return stamps.map((s) => names.get(s) ?? s);
}

async function lastStep(history: History) {
  let stamp = "";
  for await (const e of history.entries("r1", "root")) if (e.type === "step") stamp = e.stamp;
  return stamp;
}

const answerOpen = async (engine: Engine) => {
  await until(() =>
    (engine.data("r1")?.list() ?? []).some(
      (i) => i.record.type === "request" && i.record.request.status === "open",
    ),
  );
  const outcome = await engine
    .data("r1")
    ?.answer(
      { instance: "root", state: "Ask", key: "ok" },
      { action: "accept", value: { decision: "approve" } },
      user,
    );
  expect(outcome).toMatchObject({ accepted: true });
};

describe("the working checkpoint", () => {
  it("is written at every leaf entry, after the log, and is not committed; run.json only when it changes", async () => {
    const { engine, hash, history, runStore, commits } = await setup();
    await heldAt(engine, hash, 2);
    const folder = runFolder("r1");
    const record = await readJson(runStore, `${folder}/run.json`);
    const snapshot = await readJson(runStore, `${folder}/instances/root/snapshot.json`);
    const step = await lastStep(history);
    // run.json changed beyond its stamp only at the start (statewalker-fsm#265): it stays.
    expect(record.stamp).toBe(commits[0]);
    expect(record).toMatchObject({ status: "running", pinned: [hash] });
    expect((await history.restore("r1")).stamp).toBe(step);
    expect(snapshot).toMatchObject({
      stamp: step,
      step: 3,
      machine: { path: ["P", "Work"] },
      variables: { limit: 5, count: 3 },
    });
    // Only the start was committed: the head's run.json is the start's.
    expect(await labelsOf(history, commits)).toEqual(["start"]);
    const repo = await webrunVcs().open(runStore.files, folder);
    const head = (await repo.head()) as string;
    const committed = JSON.parse(decoder.decode(await repo.read(head, "run.json")));
    expect(committed.stamp).toBe(commits[0]);
    expect(await repo.read(head, "instances/root/data/out.txt")).toBeUndefined();
  });

  it("commits at start and at the end only: data writes and asks do not commit", async () => {
    const { engine, hash, history, commits } = await setup();
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await answerOpen(engine);
    await run.finished;
    expect(await labelsOf(history, commits)).toEqual(["start", "end"]);
  });

  it("commits at the next leaf entry once the log timeout passed", async () => {
    const { engine, hash, history, commits, clock } = await setup({ logTimeout: 1000 });
    engine.bus.on("step", (s) => {
      if (s.step === 1) (clock as ManualClock).advance(2000);
    });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await answerOpen(engine);
    await run.finished;
    expect(await labelsOf(history, commits)).toEqual(["start", "step 2", "end"]);
  });

  it("is what restore gives at the run's last entry, the log after it folded in", async () => {
    const { engine, hash, history, runStore } = await setup();
    await heldAt(engine, hash, 3);
    const path = `${runFolder("r1")}/instances/root/snapshot.json`;
    const saved = await readJson(runStore, path);
    // A value only the checkpoint holds shows the restore read it, not the head commit.
    saved.variables.marker = "from the checkpoint";
    await runStore.files.write(path, [encoder.encode(JSON.stringify(saved))]);
    const state = await history.restore("r1");
    expect(state.stamp).toBe(await lastStep(history));
    expect(state.instances[0].variables).toMatchObject({ count: 4, marker: "from the checkpoint" });
    expect(await state.read("root", "out.txt")).toBe("visit 2");
    // At a stamp, restore stays on commits and the log: the checkpoint is never older history.
    const at = await history.restore("r1", state.stamp);
    expect(at.instances[0].variables).not.toHaveProperty("marker");
    expect(at.instances[0].variables).toMatchObject({ count: 4 });
  });

  it("is ignored when torn: the head commit and the log give the run", async () => {
    const { engine, hash, history, runStore } = await setup();
    await heldAt(engine, hash, 3);
    const folder = runFolder("r1");
    await runStore.files.write(`${folder}/run.json`, [encoder.encode('{"layout":1,"ru')]);
    await runStore.files.write(`${folder}/instances/root/snapshot.json`, [encoder.encode("{")]);
    const state = await history.restore("r1");
    expect(state.stamp).toBe(await lastStep(history));
    expect(state.instances[0].machine.path).toEqual(["P", "Work"]);
    expect(state.instances[0].variables).toMatchObject({ count: 4 });
    expect(await state.read("root", "out.txt")).toBe("visit 2");
  });

  it("a reloaded run commits what was checkpointed but not committed before the reload", async () => {
    const { engine, hash, runStore, clock, another } = await setup({ logTimeout: 1000 });
    await heldAt(engine, hash, 3, 8);
    // Dropped at Work's visit 5: out.txt (visit 2) is checkpointed, never committed.
    const second = await another();
    const commits: string[] = [];
    second.engine.bus.on("run.committed", ({ commit }) => {
      commits.push(commit);
    });
    let advanced = false;
    second.engine.bus.on("step", () => {
      if (!advanced) (clock as ManualClock).advance(2000);
      advanced = true;
    });
    await second.history.resume("r1");
    await until(() => commits.length > 0);
    const repo = await webrunVcs().open(runStore.files, runFolder("r1"));
    const read = async (path: string) => {
      const bytes = await repo.read(commits[0], path);
      return bytes && decoder.decode(bytes);
    };
    expect(await read("instances/root/data/out.txt")).toBe("visit 2");
    let steps = 0;
    for (const chunk of await repo.list(commits[0], "instances/root/log")) {
      const text = (await read(`instances/root/log/${chunk}`)) ?? "";
      steps += text.split("\n").filter((l) => l.includes('"type":"step"')).length;
    }
    // Every step logged before the reload, and the first after it, are in the commit.
    expect(steps).toBeGreaterThanOrEqual(5);
  });
});

describe("what follows the checkpoint", () => {
  it("the run index: written when the run's status or waiting state changes, not every step", async () => {
    const memory = filesRunStore(new MemFilesApi());
    const { store, writes } = counted(memory);
    const { engine, hash, history } = await setup({ runStore: store });
    const index = "/index/runs/r1.json";
    const run = await engine.start({
      process: hash,
      actor: user,
      runId: "r1",
      parameters: { limit: 20 },
    });
    await until(() => (engine.data("r1")?.list() ?? []).some((i) => i.record.type === "request"));
    await tick();
    // 20 leaf entries: the start's commit, then the run starts waiting.
    expect(writes.get(index)).toBe(2);
    const [entry] = await history.runs();
    // Its stamp is the last checkpoint's: the last leaf entry (the request follows it).
    expect(entry.stamp).toBe(await lastStep(history));
    expect(entry).toMatchObject({ status: "running" });
    await answerOpen(engine);
    await run.finished;
    const [ended] = await history.runs();
    expect(ended).toMatchObject({ status: "completed" });
    expect(writes.get(index)).toBeLessThanOrEqual(4);
  });

  it("openFile without ?at=: a file checkpointed but not committed opens", async () => {
    const { engine, hash, history } = await setup();
    await heldAt(engine, hash, 3);
    const opened = await history.openFile("r1", "run:root/data/out.txt", { actor: user });
    let text = "";
    for await (const bytes of opened.content) text += decoder.decode(bytes);
    expect(text).toBe("visit 2");
    expect(opened.reference).toMatchObject({ uri: "run:root/data/out.txt", size: 7 });
  });

  it("history.record gives run.json as last written: current but for its stamp (#265)", async () => {
    const { engine, hash, history, commits } = await setup();
    await heldAt(engine, hash, 2);
    const record = await history.record("r1");
    expect(record).toMatchObject({ run: "r1", hash, pinned: [hash], status: "running" });
    expect(record?.stamp).toBe(commits[0]);
    expect((await history.restore("r1")).stamp).toBe(await lastStep(history));
  });

  it("restore and resume read the tail after the head commit, not the whole run (#265)", async () => {
    // run.json lags behind (written only when it changes beyond its stamp): the head commit
    // bounds what a restore reads back and what a resume takes into the next commit.
    const measure = async (limit: number) => {
      const { store, read } = readCounted(filesRunStore(new MemFilesApi()));
      const { engine, hash, history, another } = await setup({
        runStore: store,
        logTimeout: 1e12,
        commitEntries: 20,
      });
      await engine.start({ process: hash, actor: user, runId: "r1", parameters: { limit } });
      await until(() => (engine.data("r1")?.list() ?? []).some((i) => i.record.type === "request"));
      await history.settled("r1");
      read.bytes = 0;
      await history.restore("r1");
      const restored = read.bytes;
      const next = await another();
      read.bytes = 0;
      await next.history.resume("r1", { paused: true });
      return { restored, resumed: read.bytes };
    };
    const [short, long] = [await measure(30), await measure(240)];
    // 8 times the steps: about the same reads (they grew 8 times and more before).
    expect(long.restored / short.restored).toBeLessThan(2.5);
    expect(long.resumed / short.resumed).toBeLessThan(2.5);
  });
});

describe("a Debug session's view of a run stopped between commits (merge gate on #293)", () => {
  it("stands at the run's last entry, not at its last commit's", async () => {
    const { engine, hash, another } = await setup({ logTimeout: 1e12, commitEntries: 1e9 });
    await heldAt(engine, hash, 3);
    const fresh = await another();
    const whole = await fresh.history.restore("r1");
    const api = createEngineApi({ engine: fresh.engine, history: fresh.history });
    const view = await api.attach(user, "r1");
    expect(view.instances).toEqual(whole.instances.map(({ stamp: _, ...i }) => i));
    expect(view.stamp).toBe(whole.stamp);
  });
});
