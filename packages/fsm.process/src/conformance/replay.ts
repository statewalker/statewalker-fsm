// The replay-everything mode (statewalker-root#698, design statewalker-root#687): after every
// checkpoint, all memory is dropped and the run is reloaded from the store, twice, by new engines
// with a later clock. Each reload re-runs every active handler and evaluates every trigger again;
// the run must rest in the same state both times. Process code that is not idempotent (a counting
// handler, a handler appending to a file, a trigger with hidden memory, a trigger that writes, an
// exit or a cleanup that does not "make it so") changes what the second reload leaves, and fails.
//
// Within each reload, every trigger evaluation, exit handler and cleanup runs twice in a row (the
// reloading engines load the process through a checking loader): a trigger must answer the same
// and leave its view as it found it; an exit handler or a cleanup run again must change nothing.
//
// The reloads run on a copy of the run store, taken while the engine waits at the checkpoint and
// between the history's commits (statewalker-fsm#476): the run under test goes on undisturbed. A
// scenario's `setup` plugs the mode into every engine it creates when its host carries a
// {@link Replay} (`host.replay`).
import type {
  CleanupHandler,
  Clock,
  Engine,
  ExitContext,
  ExitHandler,
  LoadedTrigger,
  ProcessLoader,
  RunStore,
} from "../core/index.ts";
import { dataFolder, instancesFolder, sharedFolder, utf8Text } from "../core/index.ts";
import { type History, writeCheckpoint } from "../history/index.ts";
import { ConformanceError, json } from "./util.ts";

/** Thrown (through {@link Replay.verify}) when a reload changed what the run rests in. */
export class NonIdempotentError extends ConformanceError {
  constructor(message: string) {
    super(message);
    this.name = "NonIdempotentError";
  }
}

/**
 * A new engine and history over a run store, with a clock, as a scenario's setup makes one; its
 * process loader is the setup's, passed through `wrap`.
 */
export type ReplayEngines = (
  runStore: RunStore,
  clock: Clock,
  wrap: (loader: ProcessLoader) => ProcessLoader,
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
      /**
       * The engine's history: the copy is taken between its commits of the run, so that the
       * copy's head commit has its whole tree (statewalker-fsm#476).
       */
      history: Pick<History, "betweenCommits">;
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

/** How long a reload may take to rest before the mode gives up on it (ms). */
const REST_TIMEOUT = 15_000;

/** `history.settled(run)`, or a failure once the run did not rest within {@link REST_TIMEOUT}. */
async function settled(history: History, run: string, since: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const left = Math.max(0, REST_TIMEOUT - (Date.now() - since));
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new ConformanceError(
            `run ${run}: a reload did not rest within ${REST_TIMEOUT} ms (it waits for something only the scenario gives)`,
          ),
        ),
      left,
    );
  });
  try {
    await Promise.race([history.settled(run), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Resolves the run's resting state once the run is settled and stays so. `settled` does not see a
 * resumed handler still working (its form is already open): the rest counts only once the state
 * stays the same over a few turns.
 */
async function rest(runStore: RunStore, engine: Engine, history: History, run: string) {
  let last = "";
  let same = 0;
  const since = Date.now();
  for (let turn = 0; turn < 200 && same < STABLE_TURNS; turn++) {
    await settled(history, run, since);
    await new Promise((resolve) => setTimeout(resolve, 2));
    const now = json(await restingState(runStore, engine, run));
    same = now === last ? same + 1 : 0;
    last = now;
  }
  return last;
}

/** Every data and shared file of the run, by path: what an exit or a cleanup may change. */
async function runFiles(runStore: RunStore, run: string): Promise<Record<string, string>> {
  const folders = [sharedFolder(run)];
  if (await runStore.files.exists(instancesFolder(run))) {
    for await (const entry of runStore.files.list(instancesFolder(run))) {
      if (entry.kind === "directory") folders.push(dataFolder(run, entry.name));
    }
  }
  const files: Record<string, string> = {};
  for (const folder of folders) {
    if (!(await runStore.files.exists(folder))) continue;
    for await (const entry of runStore.files.list(folder, { recursive: true })) {
      if (entry.kind === "file") files[entry.path] = await text(runStore.files.read(entry.path));
    }
  }
  return files;
}

/**
 * The checking loader of a reload: each process it loads has its triggers, exit handlers and
 * cleanup kinds run twice in a row. What is not idempotent goes to `problems`; the engine sees the
 * first run's result.
 */
function twiceLoader(
  loader: ProcessLoader,
  runStore: RunStore,
  run: string,
  problems: string[],
): ProcessLoader {
  /** What an exit or a cleanup may change: the variables it was given and the run's files. */
  const effects = async (ctx: ExitContext) =>
    json({ variables: ctx.variables, files: await runFiles(runStore, run) });
  const twice = async (what: string, ctx: ExitContext, step: () => void | Promise<void>) => {
    await step();
    const once = await effects(ctx);
    await step();
    const again = await effects(ctx);
    if (once !== again) problems.push(`${what} is not idempotent\n${difference(once, again)}`);
  };
  return {
    async load(hash) {
      const loaded = await loader.load(hash);
      const { module } = loaded;
      const name = loaded.bundle.manifest.name;
      const triggers: Record<string, LoadedTrigger> = {};
      for (const [state, trigger] of Object.entries(module.triggers ?? {})) {
        triggers[state] = {
          ...trigger,
          async evaluate(input) {
            const before = json(input);
            const first = await trigger.evaluate(input);
            if (json(input) !== before) {
              problems.push(`the trigger of ${name}/${state} wrote into the data it observes`);
            }
            const second = await trigger.evaluate(input);
            if (json(first) !== json(second)) {
              problems.push(
                `the trigger of ${name}/${state} answers ${json(first)}, then ${json(second)}, on the same data`,
              );
            }
            return first;
          },
        };
      }
      const exits: Record<string, ExitHandler> = {};
      for (const [state, exit] of Object.entries(module.exits ?? {})) {
        exits[state] =
          typeof exit === "function"
            ? (ctx) => twice(`the exit handler of ${name}/${state}`, ctx, () => exit(ctx))
            : exit;
      }
      const cleanups: Record<string, CleanupHandler> = {};
      for (const [kind, cleanup] of Object.entries(module.cleanups ?? {})) {
        cleanups[kind] =
          typeof cleanup === "function"
            ? (params, ctx) =>
                twice(`the cleanup kind ${name}/${kind}`, ctx, () => cleanup(params, ctx))
            : cleanup;
      }
      return { ...loaded, module: { ...module, triggers, exits, cleanups } };
    },
  };
}

/** Writes the run's checkpoint as its history would at its next leaf entry. */
async function checkpointNow(runStore: RunStore, engine: Engine, history: History, run: string) {
  const state = await history.restore(run);
  const snapshots = (engine.snapshot(run) ?? []).map((s) => ({ ...s, stamp: state.stamp }));
  await writeCheckpoint(runStore.files, run, state.run, snapshots);
}

async function text(content: AsyncIterable<Uint8Array>): Promise<string> {
  return utf8Text(content);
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
    history: Pick<History, "betweenCommits">;
    clock: Clock;
    copyStore: () => RunStore | Promise<RunStore>;
    engines: ReplayEngines;
  },
) {
  const copy = await options.copyStore();
  // Between the history's commits (statewalker-fsm#476): a commit under way, out of the engine's
  // gate (a terminate's, the history's own queue), would move the head while the copy lists the
  // store, and the copy would hold the new head without the objects it was listed before.
  await options.history.betweenCommits(run, () => copyStore(options.runStore, copy));
  const clock = fixedClock(options.clock.now() + LATER);
  const rests: string[] = [];
  const problems: string[] = [];
  const wrap = (loader: ProcessLoader) => twiceLoader(loader, copy, run, problems);
  for (let reload = 0; reload < 2; reload++) {
    const { engine, history } = options.engines(copy, clock, wrap);
    // A run whose root ended at this checkpoint has nothing left to re-run.
    const state = await history.restore(run);
    const root = state.instances.find((i) => i.instance === "root");
    if (state.run.status !== "running" || !root?.machine.path.length) break;
    await history.resume(run);
    rests.push(await rest(copy, engine, history, run));
    // What the run holds in memory now is what its next checkpoint writes: it is written, so the
    // next reload starts from everything this one did (a variable a handler set while waiting).
    await checkpointNow(copy, engine, history, run);
    if (problems.length) throw new NonIdempotentError(`run ${run}: ${problems[0]}`);
  }
  const [first, second] = rests;
  if (first !== undefined && second !== undefined && first !== second) {
    throw new NonIdempotentError(
      `run ${run}: reloading at a checkpoint and re-running its handlers and triggers changed what it rests in\n${difference(first, second)}`,
    );
  }
}
