// The operations at scale (statewalker-root#772): what an operator does to the largest runs that
// work, on the harness's scenario (scale-harness.ts). A group of operations (`ScaleOperation`,
// core/budgets.ts) shares one prepared shape and runs on it in order; each is measured on its own
// (wall clock, CPU time, the run store's and the process code's work) and checked for what it
// must do at any size:
//
// - reload: another engine resumes every run of a live tree; every waiting leaf still waits.
// - cancel / terminate: the live tree ends, every instance ended (`cancelled` / `terminated`).
// - page: the first page, a page from the middle and from the end, the middle narrowed to the
//   root, and reading the whole history page by page (`SHAPE_SCAN_PAGE` entries each).
// - restore: the run at an old step, at the middle and at its end (time travel).
// - archive: the ended run moves off the run store into the archive store, and is reloaded.
// - restart: Restart from here at an old step, paused: a new run on a branch of the original.
// - migrate: every run, waiting, moves to a changed version of its process.
import {
  filesProcessLibrary,
  ROOT_INSTANCE,
  type RunHandle,
  type ScaleOperation,
  type ScaleShape,
  SHAPE_FIRST_PAGE,
  SHAPE_SCAN_PAGE,
} from "../core/index.ts";
import { createEngineApi } from "../debug/index.ts";
import { buildLibrary, type ProcessBundle } from "../definitions/index.ts";
import type { ArchiveStore, History, HistoryEntry, RunState } from "../history/index.ts";
import { user } from "./engine-scenarios.ts";
import { sweepWork } from "./scale-growth.ts";
import { type PreparedShape, prepareShape, type ScaleHost, shapeLibrary } from "./scale-harness.ts";
import { newScaleWork, type ScaleWork } from "./scale-work.ts";
import { check, json } from "./util.ts";

/** A host of the operations: a harness host, and the archive store `archive` moves runs to. */
export type OperationsHost = ScaleHost & {
  archiveStore?(): ArchiveStore | Promise<ArchiveStore>;
};

/** What one operation cost. */
export type OperationMeasure = {
  /** Wall clock and CPU time (ms). */
  wallMs: number;
  cpuMs?: number;
  /** The run store's and the process code's work, the same on every runner. */
  work: ScaleWork;
  /** Its parts, by name (ms), and what it counted. */
  details: Record<string, number>;
};

/** What a group of operations cost on one prepared shape. */
export type OperationsMeasures = {
  shape: ScaleShape;
  runs: number;
  /** Instances across the runs, roots included. */
  instances: number;
  /** The first run's history entries, when an operation read them all. */
  entries?: number;
  /** Building the library, and preparing the shape: starting the runs until they settled (ms). */
  buildMs: number;
  prepareMs: number;
  /** The most memory sampled while it ran (bytes), when the host reads it. */
  peakBytes?: number;
  operations: Partial<Record<ScaleOperation, OperationMeasure>>;
};

/** What the operations of a group share: the prepared shape, and the engine the runs live on. */
type Context = PreparedShape & {
  host: OperationsHost;
  live: { engine: PreparedShape["setup"]["engine"]; history: History };
  handles: RunHandle[];
  /** The second version of the root process (`migrate`). */
  v2?: ProcessBundle[];
  /** Stamps of the first run's history, read once (`marks`). */
  marks?: Marks;
  /** Time between `pause` and `resume` is an operation's set-up, not counted as its own. */
  pause(): void;
  resume(): void;
};

/** Stamps of a run's history: its first step, at 1 %, the middle, 99 %, and its last entry. */
export type Marks = {
  count: number;
  firstStep: string;
  early: string;
  /** The last step at or before `early`: where Restart from here starts. */
  earlyStep: string;
  middle: string;
  late: string;
  last: string;
};

const workSince = (before: ScaleWork, now: ScaleWork): ScaleWork => {
  const out = newScaleWork();
  for (const key of Object.keys(out) as Array<keyof ScaleWork>) out[key] = now[key] - before[key];
  return out;
};

/** The open requests of a run's state data. */
const openRequests = (data: { list(): Array<{ instance: string; record: unknown }> } | undefined) =>
  (data?.list() ?? []).filter(
    ({ record }) =>
      (record as { type: string }).type === "request" &&
      (record as { request: { status: string } }).request.status === "open",
  );

/** Reads a run's whole history page by page; calls `each` with every entry and its position. */
async function scan(
  history: History,
  run: string,
  each: (entry: HistoryEntry, index: number) => void = () => {},
): Promise<{ count: number; pages: number }> {
  let count = 0;
  let pages = 0;
  let since: string | undefined;
  for (;;) {
    const page = await history.page(run, { ...(since ? { since } : {}), limit: SHAPE_SCAN_PAGE });
    pages++;
    for (const entry of page.entries) each(entry, count++);
    if (!page.next) return { count, pages };
    since = page.next;
  }
}

/** Reads the marks of a run's history: what the operations start at, read before they are measured. */
export async function marksOf(history: History, run: string): Promise<Marks> {
  const stamps: string[] = [];
  const steps: string[] = [];
  const { count } = await scan(history, run, (entry) => {
    stamps.push(entry.stamp);
    if (entry.type === "step") steps.push(entry.stamp);
  });
  check(count > 0 && steps.length, `run ${run} has a history with a step: ${count} entries`);
  const at = (f: number) => stamps[Math.min(count - 1, Math.floor(count * f))];
  const early = at(0.01);
  return {
    count,
    firstStep: steps[0],
    early,
    earlyStep: steps.filter((step) => step <= early).pop() ?? steps[0],
    middle: at(0.5),
    late: at(0.99),
    last: stamps[count - 1],
  };
}

/** The stamps the run loop read before the operation. */
function marksIn(c: Context): Marks {
  check(c.marks, "the history's stamps are read");
  return c.marks;
}

/** The second version of the root process: the harness's library at version 2. */
async function secondVersion(host: OperationsHost, depth: number): Promise<ProcessBundle[]> {
  const built = await buildLibrary(shapeLibrary(depth, { version: 2 }), { bundler: host.bundler });
  check(built.valid, `the second version builds: ${json(built.issues)}`);
  return built.bundles;
}

/** Every instance of the run ended with `status`. */
async function checkEnded(history: History, run: string, status: string, perRun: number) {
  await history.settled(run);
  const state = await history.restore(run);
  check(state.instances.length === perRun, `run ${run} keeps its ${perRun} instances`);
  const other = state.instances.filter((i) => i.status !== status);
  check(!other.length, `every instance of ${run} is ${status}: ${json(other.slice(0, 3))}`);
}

const ended = (status: "cancelled" | "terminated") => async (c: Context) => {
  const details = { instances: 0 };
  for (const [i, run] of c.runIds.entries()) {
    const handle = c.handles[i];
    const end =
      status === "cancelled"
        ? await handle.cancel({ actor: user })
        : await handle.terminate({ actor: user });
    check(end.status === status, `run ${run} ends ${status}: ${json(end)}`);
    await c.live.history.settled(run);
    details.instances += c.perRun;
  }
  return {
    details,
    check: async () => {
      for (const run of c.runIds) await checkEnded(c.live.history, run, status, c.perRun);
    },
  };
};

type Step = (c: Context) => Promise<{
  details?: Record<string, number>;
  /** What the operation must have done, checked after it is measured. */
  check?: () => Promise<void>;
}>;

const OPERATIONS: Record<ScaleOperation, Step> = {
  async reload(c) {
    for (const run of c.runIds) {
      check(c.setup.engine.release(run), `the first engine releases ${run} at rest`);
    }
    const other = c.setup.another();
    const handles = [];
    for (const run of c.runIds) {
      handles.push(await other.history.resume(run));
      await other.history.settled(run);
    }
    c.live = other;
    c.handles = handles;
    return {
      details: { runs: c.runIds.length },
      check: async () => {
        for (const run of c.runIds) {
          const open = openRequests(other.engine.data(run)).length;
          check(open === c.shape.waiting, `${c.shape.waiting} leaves of ${run} wait: ${open}`);
        }
      },
    };
  },

  cancel: ended("cancelled"),
  terminate: ended("terminated"),

  async page(c) {
    const run = c.runIds[0];
    const marks = marksIn(c);
    const time = async <T>(fn: () => Promise<T>): Promise<[T, number]> => {
      const begin = performance.now();
      const out = await fn();
      return [out, performance.now() - begin];
    };
    const history = c.live.history;
    const [first, firstMs] = await time(() => history.page(run, { limit: SHAPE_FIRST_PAGE }));
    const [middle, middleMs] = await time(() =>
      history.page(run, { since: marks.middle, limit: SHAPE_FIRST_PAGE }),
    );
    const [late, lateMs] = await time(() =>
      history.page(run, { since: marks.late, limit: SHAPE_FIRST_PAGE }),
    );
    const [root, rootMs] = await time(() =>
      history.page(run, {
        since: marks.middle,
        limit: SHAPE_FIRST_PAGE,
        instances: [ROOT_INSTANCE],
      }),
    );
    const [all, scanMs] = await time(() => scan(history, run));
    return {
      details: {
        firstMs,
        middleMs,
        lateMs,
        rootMs,
        scanMs,
        pages: all.pages,
        entries: all.count,
      },
      check: async () => {
        for (const [name, page, since] of [
          ["first", first, ""],
          ["middle", middle, marks.middle],
          ["late", late, marks.late],
          ["root", root, marks.middle],
        ] as const) {
          check(page.entries.length > 0, `the ${name} page has entries`);
          check(
            page.entries.every(
              (e, i) => e.stamp > since && (i === 0 || page.entries[i - 1].stamp < e.stamp),
            ),
            `the ${name} page continues from its stamp, in stamp order`,
          );
        }
        check(
          root.entries.every((e) => e.instance === ROOT_INSTANCE),
          "the narrowed page holds the root's entries only",
        );
        check(all.count === marks.count, `the scan reads every entry: ${all.count}`);
      },
    };
  },

  async restore(c) {
    const run = c.runIds[0];
    const marks = marksIn(c);
    const history = c.live.history;
    const details: Record<string, number> = {};
    const states: Array<{ at: string | undefined; state: RunState }> = [];
    for (const [name, at] of [
      ["oldStepMs", marks.firstStep],
      ["middleMs", marks.middle],
      ["lastMs", undefined],
    ] as const) {
      const begin = performance.now();
      states.push({ at, state: await history.restore(run, at) });
      details[name] = performance.now() - begin;
    }
    return {
      details,
      check: async () => {
        for (const { at, state } of states) {
          check(
            state.stamp === (at ?? marks.last),
            `restored at ${at ?? "the end"}: ${state.stamp}`,
          );
          check(state.instances.length > 0, "the restored run has its root");
        }
      },
    };
  },

  async archive(c) {
    const run = c.runIds[0];
    const history = c.live.history;
    const begin = performance.now();
    const before = { ...c.work };
    const archived = await history.archive(run);
    const archiveMs = performance.now() - begin;
    const archiving = workSince(before, c.work);
    const reloadBegin = performance.now();
    const between = { ...c.work };
    await history.reload(run);
    const reloadMs = performance.now() - reloadBegin;
    const reloading = workSince(between, c.work);
    // The run store's bytes of each part (statewalker-fsm#230): a reload writes the run's working
    // files back, uncompressed, besides its repository.
    const read = sweepWork["bytes read"];
    const stored = sweepWork["bytes stored"];
    return {
      details: {
        archiveMs,
        reloadMs,
        bytes: archived.bytes,
        archiveRead: read(archiving),
        archiveStored: stored(archiving),
        reloadRead: read(reloading),
        reloadStored: stored(reloading),
      },
      check: async () => {
        const record = await history.record(run);
        check(record?.status === "completed", `the reloaded run reads: ${json(record)}`);
        if (c.marks) {
          const { count } = await scan(history, run);
          check(count === c.marks.count, `the reloaded run keeps its history: ${count}`);
        }
      },
    };
  },

  async restart(c) {
    const run = c.runIds[0];
    const marks = marksIn(c);
    const at = marks.earlyStep;
    const api = createEngineApi({ engine: c.live.engine, history: c.live.history });
    const alt = `${run}-alt`;
    await api.restartFrom(user, run, { at, runId: alt, paused: true });
    return {
      details: {},
      check: async () => {
        const record = await c.live.history.record(alt);
        check(record?.alternativeOf, `the restart is an alternative: ${json(record)}`);
        const handle = c.live.engine.handle(alt);
        check(handle, "the restarted run is live");
        await handle.terminate({ actor: user });
        await c.live.history.settled(alt);
      },
    };
  },

  async migrate(c) {
    const v2 = c.v2;
    check(v2, "the second version is built");
    const library = filesProcessLibrary(c.setup.runStore.files);
    const api = createEngineApi({ engine: c.live.engine, history: c.live.history, library });
    const hash = v2.find((b) => b.manifest.name === "L0")?.manifest.hash as string;
    // Published before it is measured: the migration resolves the new process from the library.
    c.pause();
    await api.publish(user, v2);
    c.resume();
    let changed = 0;
    for (const run of c.runIds) {
      const report = await api.migrate(user, run, { to: hash });
      check(report.clean && !report.same, `run ${run} migrates: ${json(report)}`);
      changed++;
    }
    return {
      details: { runs: changed },
      check: async () => {
        for (const run of c.runIds) {
          await c.live.history.settled(run);
          const record = await c.live.history.record(run);
          check(record?.hash === hash, `run ${run} runs version 2: ${json(record?.hash)}`);
        }
      },
    };
  },
};

/**
 * Prepares `shape` (over `BASE_SHAPE`) on the host and runs `operations` on it in order (a group
 * of `SCALE_OPERATION_SWEEPS`, core/budgets.ts): each measured on its own and checked.
 */
export async function runOperations(
  host: OperationsHost,
  given: Partial<ScaleShape>,
  operations: readonly ScaleOperation[],
): Promise<OperationsMeasures> {
  let peak = 0;
  const sample = host.memory
    ? () => {
        peak = Math.max(peak, host.memory?.() ?? 0);
      }
    : undefined;
  const sampler = sample ? setInterval(sample, 25) : undefined;
  try {
    sample?.();
    const archive = operations.includes("archive") ? await host.archiveStore?.() : undefined;
    check(!operations.includes("archive") || archive, "the host gives an archive store");
    const depth = given.depth ?? 0;
    const v2 = operations.includes("migrate") ? await secondVersion(host, depth) : undefined;
    const prepared = await prepareShape(host, given, {
      ...(archive ? { archive } : {}),
      ...(v2 ? { bundles: v2 } : {}),
    });
    const s = prepared.setup;
    // Every run rests: the waiting leaves wait, the others ended.
    if (!prepared.shape.waiting) {
      for (const handle of prepared.handles) {
        const end = await handle.finished;
        check(end.status === "completed", `the run completes: ${json(end)}`);
      }
      for (const run of prepared.runIds) await s.history.settled(run);
    }
    const prepareMs = performance.now() - prepared.begin;
    // Time an operation spends on its own set-up (publishing a process) is not its own.
    let paused = 0;
    let pausedAt = 0;
    const c: Context = {
      ...prepared,
      host,
      live: { engine: s.engine, history: s.history },
      handles: prepared.handles,
      ...(v2 ? { v2 } : {}),
      pause() {
        pausedAt = performance.now();
      },
      resume() {
        paused += performance.now() - pausedAt;
      },
    };
    const measured: OperationsMeasures["operations"] = {};
    for (const operation of operations) {
      // The stamps an operation reads are read before it is measured.
      if (["page", "restore", "restart"].includes(operation)) {
        c.marks ??= await marksOf(c.live.history, c.runIds[0]);
      }
      sample?.();
      paused = 0;
      const before = { ...c.work };
      const cpuBegin = host.cpuTime?.();
      const begin = performance.now();
      const step = await OPERATIONS[operation](c);
      const wallMs = performance.now() - begin - paused;
      const cpuEnd = host.cpuTime?.();
      const work = workSince(before, c.work);
      sample?.();
      await step.check?.();
      measured[operation] = {
        wallMs,
        ...(cpuBegin !== undefined && cpuEnd !== undefined ? { cpuMs: cpuEnd - cpuBegin } : {}),
        work,
        details: step.details ?? {},
      };
    }
    return {
      shape: prepared.shape,
      runs: prepared.runIds.length,
      instances: prepared.perRun * prepared.runIds.length,
      ...(c.marks ? { entries: c.marks.count } : {}),
      buildMs: prepared.buildMs,
      prepareMs,
      ...(sample ? { peakBytes: peak } : {}),
      operations: measured,
    };
  } finally {
    if (sampler) clearInterval(sampler);
  }
}
