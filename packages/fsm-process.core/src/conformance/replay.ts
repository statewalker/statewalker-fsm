// The replay-everything mode (statewalker-root#698, design statewalker-root#687): after every
// checkpoint, all memory is dropped and the run is reloaded from the store, twice, by new engines
// with a later clock. Each reload re-runs every active handler and evaluates every trigger again;
// the run must rest in the same state both times. Process code that is not idempotent (a counting
// handler, a handler appending to a file, a trigger with hidden memory, a trigger that writes, an
// exit or a cleanup that does not "make it so") changes what the second reload leaves, and fails.
//
// The reloads run on a copy of the run store, taken while the engine waits at the checkpoint: the
// run under test goes on undisturbed. A scenario's `setup` plugs the mode into every engine it
// creates when its host carries a {@link Replay} (`host.replay`).
import type { Clock, Engine, RunStore } from "../core/index.ts";
import { dataFolder, sharedFolder } from "../core/index.ts";
import { type History, writeCheckpoint } from "../history/index.ts";
import { ConformanceError, json } from "./util.ts";

/** Thrown (through {@link Replay.verify}) when a reload changed what the run rests in. */
export class NonIdempotentError extends ConformanceError {
  constructor(message: string) {
    super(message);
    this.name = "NonIdempotentError";
  }
}

/** A new engine and history over a run store, with a clock: how a scenario's setup makes one. */
export type ReplayEngines = (
  runStore: RunStore,
  clock: Clock,
) => { engine: Engine; history: History };

/**
 * The replay-everything mode of one scenario run: give it to the scenario as `host.replay`, then
 * call {@link Replay.verify} once the scenario resolved.
 */
export type Replay = {
  /** Checkpoints checked so far. */
  readonly checks: number;
  /** What failed, the first failure first; the mode stops checking after one. */
  readonly failures: Error[];
  /**
   * Plugs the mode into an engine: after each of its checkpoints, the run is reloaded and
   * compared. `copyStore` gives a new, empty run store for the copy (the host's `runStore`);
   * `engines` makes the reloading engines, as the scenario's setup makes its own.
   */
  attach(
    engine: Engine,
    options: {
      runStore: RunStore;
      clock: Clock;
      copyStore: () => RunStore | Promise<RunStore>;
      engines: ReplayEngines;
    },
  ): void;
  /** Throws the first failure; throws too when the mode checked no checkpoint at all. */
  verify(): void;
};

/** How much later the reloading engines' clock is than the run's at the checkpoint (ms). */
const LATER = 1;

/** A new replay-everything mode, for one scenario run. */
export function replayEverything(): Replay {
  const failures: Error[] = [];
  let checks = 0;
  return {
    get checks() {
      return checks;
    },
    failures,
    attach(engine, options) {
      const check = async ({ run }: { run: string }) => {
        if (failures.length) return;
        try {
          await checkReload(run, options);
          checks++;
        } catch (error) {
          failures.push(error instanceof Error ? error : new Error(String(error)));
        }
      };
      engine.bus.on("step", check);
      // The checkpoints in the middle of an exit (statewalker-root#695): a reload finishes the
      // stored transition first.
      engine.bus.on("transition", check);
    },
    verify() {
      if (failures.length) throw failures[0];
      if (checks === 0) {
        throw new ConformanceError("the replay-everything mode checked no checkpoint");
      }
    },
  };
}

/** A clock fixed at `time`: the reloads see a later time, and no timer moves it further. */
function fixedClock(time: number): Clock {
  return { now: () => time, setAlarm() {}, onAlarm: () => () => {} };
}

/** Copies every file of `from` into `to`. */
async function copyStore(from: RunStore, to: RunStore) {
  for await (const entry of from.files.list("/", { recursive: true })) {
    if (entry.kind !== "file") continue;
    await to.files.write(entry.path, from.files.read(entry.path));
  }
}

/**
 * The run as it rests: its instances as the engine holds them (what its next checkpoint writes)
 * and its data files.
 */
async function restingState(runStore: RunStore, engine: Engine, run: string) {
  const instances = engine.snapshot(run) ?? [];
  const files: Record<string, string> = {};
  const folders = [...instances.map((i) => dataFolder(run, i.instance)), sharedFolder(run)];
  for (const folder of folders) {
    if (!(await runStore.files.exists(folder))) continue;
    for await (const entry of runStore.files.list(folder, { recursive: true })) {
      if (entry.kind !== "file") continue;
      files[entry.path] = await text(runStore.files.read(entry.path));
    }
  }
  return { instances, files };
}

/** Turns of the event loop a rest must stay unchanged for (see {@link rest}). */
const STABLE_TURNS = 3;

/**
 * Resolves the run's resting state once the run is settled and stays so. `settled` does not see a
 * resumed handler still working before its first `await ctx.ask` (the request it asks again is
 * already open): the rest counts only once the state stays the same over a few turns.
 */
async function rest(runStore: RunStore, engine: Engine, history: History, run: string) {
  let last = "";
  let same = 0;
  for (let turn = 0; turn < 200 && same < STABLE_TURNS; turn++) {
    await history.settled(run);
    await new Promise((resolve) => setTimeout(resolve, 2));
    const now = json(await restingState(runStore, engine, run));
    same = now === last ? same + 1 : 0;
    last = now;
  }
  return last;
}

/** Writes the run's checkpoint as its history would at its next leaf entry. */
async function checkpointNow(runStore: RunStore, engine: Engine, history: History, run: string) {
  const state = await history.restore(run);
  const snapshots = (engine.snapshot(run) ?? []).map((s) => ({ ...s, stamp: state.stamp }));
  await writeCheckpoint(runStore.files, run, state.run, snapshots);
}

async function text(content: AsyncIterable<Uint8Array>): Promise<string> {
  const decoder = new TextDecoder();
  let out = "";
  for await (const chunk of content) out += decoder.decode(chunk, { stream: true });
  return out + decoder.decode();
}

/** Where two JSON texts first differ, with some context. */
function difference(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const at = (s: string) => s.slice(Math.max(0, i - 120), i + 120);
  return `first reload:\n…${at(a)}…\nsecond reload:\n…${at(b)}…`;
}

/**
 * The check at one checkpoint: the store is copied; a new engine resumes the run on the copy and
 * takes it to rest; another new engine resumes it again from there (every active handler runs
 * again, every trigger is evaluated again) and takes it to rest. Both rests must be equal.
 */
async function checkReload(
  run: string,
  options: {
    runStore: RunStore;
    clock: Clock;
    copyStore: () => RunStore | Promise<RunStore>;
    engines: ReplayEngines;
  },
) {
  const copy = await options.copyStore();
  await copyStore(options.runStore, copy);
  const clock = fixedClock(options.clock.now() + LATER);
  const rests: string[] = [];
  for (let reload = 0; reload < 2; reload++) {
    const { engine, history } = options.engines(copy, clock);
    // A run whose root ended at this checkpoint has nothing left to re-run.
    const state = await history.restore(run);
    const root = state.instances.find((i) => i.instance === "root");
    if (state.run.status !== "running" || !root?.machine.path.length) return;
    await history.resume(run);
    rests.push(await rest(copy, engine, history, run));
    // What the run holds in memory now is what its next checkpoint writes: it is written, so the
    // next reload starts from everything this one did (a variable a handler set while waiting).
    await checkpointNow(copy, engine, history, run);
  }
  const [first, second] = rests as [string, string];
  if (first !== second) {
    throw new NonIdempotentError(
      `run ${run}: reloading at a checkpoint and re-running its handlers and triggers changed what it rests in\n${difference(first, second)}`,
    );
  }
}
