// PROTOTYPE (statewalker-root#687, aspect 4): what a checkpoint at every leaf entry costs, on any
// runtime. Portable (no Node imports): Node, the browser Worker (OPFS) and workerd (Durable Object
// SQLite) run the same code with their own run store, bundler and process loader.
//
// Modes: `none` (no history: the engine alone), `commit` (i: a run commit at every leaf entry,
// `logTimeout: 0`), `log` (ii: today, the log append per step, commits batched), `snapshot` (iii:
// the log append plus a working checkpoint per step, commits only at the end / every logTimeout).
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import type { ScenarioHost } from "../../src/conformance/index.ts";
import {
  type Actor,
  createEngine,
  type Engine,
  importLoader,
  manualClock,
  type RunHandle,
  type RunStore,
  runFolder,
  singleUserPolicy,
} from "../../src/core/index.ts";
import { buildLibrary, type ProcessBundle } from "../../src/definitions/index.ts";
import { createHistory, type History, type HistoryOptions } from "../../src/history/index.ts";

export type Mode = "none" | "commit" | "commit64" | "log" | "snapshot";

/** PROTOTYPE: run repositories without reflogs (REFLOG=0 / reflog: false), else as today. */
export const benchOptions = { reflog: true };
export type Workload = "loop" | "expense" | "counter" | "pure";
export type BenchHost = Omit<ScenarioHost, "scale"> & { now(): number };

const user: Actor = { kind: "person", id: "me" };
const START = Date.UTC(2026, 0, 1);
const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

function lib(states: object[], transitions: string[][], code: string) {
  return {
    "P/process.json": json({ name: "P", version: 1, description: "A bench process." }),
    "P/process.fsm.json": json({
      key: "P",
      description: "The bench process.",
      outcome: "Done.",
      transitions,
      states: states.map((s) => ({ description: "A state.", outcome: "Done.", ...s })),
    }),
    "P/triggers/p.ts": code,
  };
}

/**
 * The long process: `Work` loops until it was entered `limit` times (a parameter), keeping its
 * count and a note, and writing `out.txt` every 10th visit; then `Wait` waits (no handler).
 */
export const loopLibrary = (count = "  ctx.variables.count = ctx.visit;", writes = true) =>
  lib(
    [
      { key: "Work", events: { again: "Again.", next: "Enough." } },
      { key: "Wait", events: { go: "Go." } },
    ],
    [
      ["", "*", "Work"],
      ["Work", "again", "Work"],
      ["Work", "next", "Wait"],
      ["Wait", "go", ""],
    ],
    [
      `export async function Work(ctx: any) {`,
      count,
      `  ctx.variables.note = "visit " + ctx.visit;`,
      writes
        ? `  if (ctx.visit % 10 === 0) await ctx.files.write("out.txt", "visit " + ctx.visit);`
        : "",
      `  return ctx.visit < ctx.variables.limit ? "again" : "next";`,
      `}`,
      `export function Wait() {}`,
      ``,
    ].join("\n"),
  );

/** Expense, looped: Collect asks, Review asks, back to Collect; after `limit` entries, Wait. */
export const expenseLibrary = () =>
  lib(
    [
      {
        key: "Collect",
        events: { collected: "Described." },
        asks: {
          details: {
            kind: "questions",
            message: "Describe it",
            schema: {
              type: "object",
              properties: { title: { type: "string" }, amount: { type: "number" } },
              required: ["title", "amount"],
            },
          },
        },
      },
      {
        key: "Review",
        events: { approve: "Approved.", enough: "Enough." },
        asks: { ok: { kind: "approval", message: "Approve?" } },
      },
      { key: "Wait", events: { go: "Go." } },
    ],
    [
      ["", "*", "Collect"],
      ["Collect", "collected", "Review"],
      ["Review", "approve", "Collect"],
      ["Review", "enough", "Wait"],
      ["Wait", "go", ""],
    ],
    [
      `export async function Collect(ctx: any) {`,
      `  const answer = await ctx.ask("details");`,
      `  ctx.variables.expense = answer.value;`,
      `  return "collected";`,
      `}`,
      `export async function Review(ctx: any) {`,
      `  const answer = await ctx.ask("ok");`,
      `  ctx.variables.decision = answer.value.decision;`,
      `  ctx.variables.reviewed = ctx.visit;`,
      `  return ctx.visit * 2 < ctx.variables.limit ? "approve" : "enough";`,
      `}`,
      `export function Wait() {}`,
      ``,
    ].join("\n"),
  );

/** A run store that counts what is written through it. */
export function counting(store: RunStore) {
  const stats = { writes: 0, bytes: 0, appends: 0, appendBytes: 0 };
  /** Bytes written by kind of path (git objects, logs, records, the index, …). */
  const byKind: Record<string, number> = {};
  const kindOf = (path: string) =>
    /\/\.git\/objects\//.test(path)
      ? "git-objects"
      : /\/\.git\//.test(path)
        ? `git-${path.split("/.git/")[1]}`
        : /\/log\//.test(path)
          ? "log"
          : /snapshot\.json$|run\.json$/.test(path)
            ? "records"
            : path.startsWith("/index/")
              ? "index"
              : "data";
  const inner = store.files as unknown as Record<string, unknown>;
  const files = new Proxy(inner, {
    get(target, key) {
      const value = target[key as string];
      if (key === "write" || (key === "createExclusive" && typeof value === "function")) {
        return async (path: string, content: AsyncIterable<Uint8Array> | Iterable<Uint8Array>) => {
          const parts: Uint8Array[] = [];
          for await (const part of content) {
            parts.push(part);
            stats.bytes += part.length;
          }
          stats.writes++;
          const k = kindOf(path);
          byKind[k] = (byKind[k] ?? 0) + parts.reduce((n, p) => n + p.length, 0);
          return (target[key] as (p: string, c: Uint8Array[]) => Promise<unknown>)(path, parts);
        };
      }
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as unknown as RunStore["files"];
  const counted: RunStore = {
    files,
    ...(store.append
      ? {
          append: async (path: string, bytes: Uint8Array) => {
            stats.appends++;
            stats.appendBytes += bytes.length;
            await store.append?.(path, bytes);
          },
        }
      : {}),
  };
  return { store: counted, stats: Object.assign(stats, { byKind }) };
}

export type Env = {
  runStore: RunStore;
  stats: ReturnType<typeof counting>["stats"];
  hash: string;
  make(mode: Mode): { engine: Engine; history?: History };
};

export async function environment(host: BenchHost, workload: Workload): Promise<Env> {
  const files =
    workload === "loop"
      ? loopLibrary()
      : workload === "pure"
        ? loopLibrary(undefined, false)
        : workload === "counter"
          ? loopLibrary(
              [
                "  ctx.variables.count = (ctx.variables.count ?? 0) + 1;",
                '  const seen = (await ctx.files.read("seen.txt")) ?? "";',
                '  await ctx.files.write("seen.txt", seen + ctx.visit + ",");',
                '  ctx.variables.seen = (await ctx.files.read("seen.txt"));',
              ].join("\n"),
            )
          : expenseLibrary();
  const built = await buildLibrary(files, { bundler: host.bundler });
  if (!built.valid) throw new Error(JSON.stringify(built.issues));
  const byHash = new Map<string, ProcessBundle>(built.bundles.map((b) => [b.manifest.hash, b]));
  const { store, stats } = counting(await host.runStore());
  const clock = manualClock(START);
  const loader = host.loader?.(byHash) ?? importLoader(async (h) => byHash.get(h));
  const make = (mode: Mode) => {
    const options: HistoryOptions = { vcs: webrunVcs({ reflog: benchOptions.reflog }) };
    if (mode === "commit") options.logTimeout = 0;
    // (i'): a commit per leaf entry, log chunks kept open up to 64 entries (not one per commit).
    // and no reflog.
    if (mode === "commit64") {
      Object.assign(options, { logTimeout: 0, keepChunks: true, chunkEntries: 64 });
      options.vcs = webrunVcs({ reflog: false });
    }
    if (mode === "snapshot") options.checkpoint = "snapshot";
    const history = mode === "none" ? undefined : createHistory(store, options);
    const engine = createEngine({
      runStore: store,
      clock,
      loader,
      policy: singleUserPolicy(user),
      extensions: history ? [history.extension] : [],
    });
    return { engine, ...(history ? { history } : {}) };
  };
  return { runStore: store, stats, hash: built.bundles[0].manifest.hash, make };
}

const tick = () => new Promise((r) => setTimeout(r, 0));
async function until(cond: () => boolean, what: string) {
  const end = Date.now() + 600_000;
  while (!cond() && Date.now() < end) await tick();
  if (!cond()) throw new Error(`timed out: ${what}`);
}

/** Answers every request the engine opens (Collect: details; Review: approve). */
export function answerer(engine: Engine, run: string) {
  const answer = async (state: string, key: string) => {
    const data = engine.data(run);
    const write =
      key === "details"
        ? { action: "accept" as const, value: { title: `taxi ${state}`, amount: 12 } }
        : { action: "accept" as const, value: { decision: "approve" } };
    await data?.answer({ instance: "root", state, key }, write, user);
  };
  engine.bus.on("state.data", ({ run: r, change, record }) => {
    if (r !== run || change !== "opened" || record.type !== "request") return;
    setTimeout(() => void answer(record.state, record.key), 0);
  });
  /** Answers the requests already open (after a resume). */
  return async () => {
    for (const { record } of engine.data(run)?.list() ?? []) {
      if (record.type === "request" && record.request.status === "open") {
        await answer(record.state, record.key);
      }
    }
  };
}

const waiting = (handle: RunHandle) => handle.activePath().includes("Wait");

/**
 * Resolves once the step entering `Wait` was handled by every listener before this one (the
 * history's: its log append, checkpoint or commit are done). Subscribe before start or resume.
 */
function reachedWait(engine: Engine): Promise<void> {
  return new Promise((resolve) => {
    engine.bus.on("step", ({ to }) => {
      if (to.includes("Wait")) resolve();
    });
  });
}

/** Sizes of the run repository: everything, and the git objects (count and bytes). */
export async function repoSize(store: RunStore, run: string) {
  const out = { files: 0, bytes: 0, objects: 0, objectBytes: 0, logChunks: 0 };
  const files = store.files as unknown as {
    list(p: string, o: { recursive: boolean }): AsyncIterable<{ kind: string; path: string }>;
    stats(p: string): Promise<{ size?: number } | undefined>;
  };
  for await (const e of files.list(runFolder(run), { recursive: true })) {
    if (e.kind !== "file") continue;
    const path = e.path.startsWith("/") ? e.path : `/${e.path}`;
    const size = (await files.stats(path))?.size ?? 0;
    out.files++;
    out.bytes += size;
    if (path.includes("/.git/objects/")) {
      out.objects++;
      out.objectBytes += size;
    }
    if (/\/log\/[^/]+\.jsonl$/.test(path)) out.logChunks++;
  }
  return out;
}

export type RunResult = {
  mode: Mode;
  workload: Workload;
  steps: number;
  ms: number;
  msPerStep: number;
  commits: number;
  writes: number;
  bytesWritten: number;
  appends: number;
  appendBytes: number;
  bytesPerStep: number;
  repo?: Awaited<ReturnType<typeof repoSize>>;
  byKind: Record<string, number>;
};

/** Runs `workload` for `steps` leaf entries under `mode`, until it waits in `Wait`. */
export async function runSteps(
  host: BenchHost,
  env: Env,
  mode: Mode,
  workload: Workload,
  steps: number,
  run = "r1",
): Promise<RunResult> {
  const { engine } = env.make(mode);
  let commits = 0;
  engine.bus.on("run.committed", () => {
    commits++;
  });
  if (workload === "expense") answerer(engine, run);
  const settled = reachedWait(engine);
  const before = { ...env.stats, byKind: { ...env.stats.byKind } };
  const t0 = host.now();
  const handle = await engine.start({
    process: env.hash,
    actor: user,
    runId: run,
    parameters: { limit: steps },
  });
  await until(() => waiting(handle), "the run waits");
  await settled;
  const ms = host.now() - t0;
  const writes = env.stats.writes - before.writes;
  const bytesWritten = env.stats.bytes - before.bytes;
  const appends = env.stats.appends - before.appends;
  const appendBytes = env.stats.appendBytes - before.appendBytes;
  return {
    mode,
    workload,
    steps,
    ms,
    msPerStep: ms / steps,
    commits,
    writes,
    bytesWritten,
    appends,
    appendBytes,
    bytesPerStep: (bytesWritten + appendBytes) / steps,
    byKind: Object.fromEntries(
      Object.entries(env.stats.byKind).map(([k, v]) => [k, v - (before.byKind[k] ?? 0)]),
    ),
    ...(mode === "none" ? {} : { repo: await repoSize(env.runStore, run) }),
  };
}

/** A new engine and history over the same store reload the run: restore, then resume to Wait. */
export async function reload(host: BenchHost, env: Env, mode: Mode, run = "r1") {
  const { history } = env.make(mode);
  if (!history) throw new Error("no history");
  const t0 = host.now();
  const state = await history.restore(run);
  const restoreMs = host.now() - t0;
  const t1 = host.now();
  const handle = await history.resume(run);
  await until(() => waiting(handle), "the resumed run waits");
  const resumeMs = host.now() - t1;
  return { restoreMs, resumeMs, fromCommit: state.commit, stamp: state.stamp };
}

/** What a run did, comparable between an unstopped run and a reloaded one. */
async function outcome(history: History, run: string) {
  const steps: unknown[] = [];
  for await (const e of history.entries(run, "root")) {
    if (e.type === "step") steps.push([e.step, e.event ?? null, e.to, e.visits]);
  }
  const state = await history.restore(run);
  const root = state.instances[0];
  return {
    steps,
    path: root.machine.path,
    visits: root.visits,
    variables: root.variables,
    out: (await state.read("root", "out.txt")) ?? null,
    seen: (await state.read("root", "seen.txt")) ?? null,
  };
}

/**
 * "The run continues identically from any checkpoint": for every leaf entry k of a sample run,
 * a run held after entering k (its proposal never committed: the engine is dropped there) is
 * reloaded by a new engine from what the store holds, and goes on to Wait; its step entries,
 * path, visits, variables and files must equal the unstopped run's. Returns the mismatches.
 */
export async function checkIdentical(
  host: BenchHost,
  mode: Exclude<Mode, "none">,
  workload: Workload,
  steps: number,
): Promise<{ checked: number; mismatches: string[] }> {
  const ref = await environment(host, workload);
  await runSteps(host, ref, mode, workload, steps);
  const refHistory = ref.make(mode).history as History;
  const expected = JSON.stringify(await outcome(refHistory, "r1"));
  const mismatches: string[] = [];
  let checked = 0;
  for (let k = 1; k < steps; k++) {
    const env = await environment(host, workload);
    const first = env.make(mode).engine;
    if (workload === "expense") answerer(first, "r1");
    const handle = await first.start({
      process: env.hash,
      actor: user,
      runId: "r1",
      parameters: { limit: steps },
    });
    handle.control.hold();
    // Step 0 entered the first leaf: k-1 more committed proposals enter leaf k.
    for (let i = 1; i < k; i++) {
      await until(() => handle.control.held.length === 1, `held ${i}`);
      await handle.control.step();
    }
    await until(() => handle.control.held.length === 1, `held at ${k}`);
    await tick();
    // The first engine is dropped here: everything the run needs must be in the store.
    const second = env.make(mode);
    const history = second.history as History;
    const answerOpen = workload === "expense" ? answerer(second.engine, "r1") : undefined;
    const settled = reachedWait(second.engine);
    const resumed = await history.resume("r1");
    await answerOpen?.();
    await until(() => waiting(resumed), `resumed from ${k} waits`);
    await settled;
    const got = JSON.stringify(await outcome(history, "r1"));
    checked++;
    if (got !== expected) mismatches.push(`from leaf entry ${k}: ${diff(expected, got)}`);
  }
  return { checked, mismatches };
}

function diff(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return `expected …${a.slice(Math.max(0, i - 80), i + 80)}… got …${b.slice(Math.max(0, i - 80), i + 80)}…`;
}

/**
 * The measurement plan: every workload × mode × size, except the O(N²) ones past 500 steps
 * (a commit per entry with today's reflog: `commit`, and `log` on Expense, which commits per ask).
 */
export function plan(workloads: Workload[], modes: Mode[], sizes: number[]) {
  const out: Array<{ workload: Workload; mode: Mode; steps: number }> = [];
  for (const workload of workloads) {
    for (const mode of modes) {
      for (const steps of sizes) {
        const quadratic = mode === "commit" || (mode === "log" && workload === "expense");
        if (quadratic && steps > 500) continue;
        if (workload === "pure" && mode !== "log" && mode !== "snapshot") continue;
        out.push({ workload, mode, steps });
      }
    }
  }
  return out;
}
