// A host's start: every run the run index shows running, and this engine does not advance yet, is
// opened through the engine API (statewalker/statewalker-fsm#124). The API's open restores the
// run's Run control (a debugger's pause, its breakpoints) and goes through the host's resume, which
// takes the run's lease: a run another host holds is skipped, left to it.
//
// A host whose events each carry a bounded slice (a Durable Object's engine, statewalker-fsm#522)
// opens them later instead (`resumeLater`): each open admitted by its pacer, so the opens spread
// over its events, and a call naming a run not yet opened opens it first (`resumingApi`).
import { type Actor, RunLockedError } from "../core/index.ts";
import { bindActor, ENGINE_API_METHODS, type EngineApi } from "./engine-api.ts";

/** What {@link resumeRunning} did with the running runs this engine did not advance. */
export type ResumedRuns = {
  /** Opened: this engine advances them now. */
  opened: string[];
  /** Another host holds their lease ({@link RunLockedError}): left to it. */
  locked: string[];
  /** Not opened for another reason (ended since its last commit, a refused act, …). */
  failed: Array<{ run: string; error: unknown }>;
};

/** The running runs the index shows that this engine does not advance. */
async function notLive(api: EngineApi, actor: Actor): Promise<string[]> {
  return (await api.runs(actor, { status: "running" })).filter((i) => !i.live).map((i) => i.run);
}

/** Opens `run`, as `actor`, recording what came of it in `resumed`; never throws. */
async function openInto(api: EngineApi, actor: Actor, run: string, resumed: ResumedRuns) {
  try {
    await api.open(actor, run);
    resumed.opened.push(run);
  } catch (error) {
    if (error instanceof RunLockedError) resumed.locked.push(run);
    else resumed.failed.push({ run, error });
  }
}

/**
 * Opens, as `actor` (who needs `run.control` on each), every run the index shows running that this
 * engine does not advance, one after another. Never throws for one run: see the result.
 */
export async function resumeRunning(api: EngineApi, actor: Actor): Promise<ResumedRuns> {
  const resumed: ResumedRuns = { opened: [], locked: [], failed: [] };
  for (const run of await notLive(api, actor)) await openInto(api, actor, run, resumed);
  return resumed;
}

/** Warns of each run `resumed` did not open for another reason than its lease. */
export function warnNotResumed(resumed: ResumedRuns): void {
  for (const { run, error } of resumed.failed) console.warn(`run ${run} was not resumed`, error);
}

/** Admits work of `cost` commits: undefined to go on now, else a promise of its turn (`Pacer`). */
export type Admit = (cost: number) => Promise<void> | undefined;

/** The runs a host opens over its events ({@link resumeLater}). */
export type LaterResume = {
  /** Begins opening the runs, each once `admit` lets it; resolves with what was done with all. */
  start(): Promise<ResumedRuns>;
  /** Opens `run` now if it waits to be opened, or waits for its open under way; never throws. */
  ensure(run: string): Promise<void>;
};

/**
 * Lists, as `actor`, the running runs this engine does not advance, to open them later: `start`
 * opens them one after another, each admitted by `admit` as one commit (as a start is,
 * statewalker-fsm#520), so a host whose events carry a slice each opens them over its events.
 * `ensure` opens one at once, unpaced: a request for it does not wait for the others.
 */
export async function resumeLater(
  api: EngineApi,
  actor: Actor,
  admit: Admit,
): Promise<LaterResume> {
  const queue = new Set(await notLive(api, actor));
  const opening = new Map<string, Promise<void>>();
  const resumed: ResumedRuns = { opened: [], locked: [], failed: [] };
  const open = (run: string) => {
    queue.delete(run);
    const done = openInto(api, actor, run, resumed);
    opening.set(run, done);
    return done;
  };
  let started: Promise<ResumedRuns> | undefined;
  return {
    start() {
      started ??= (async () => {
        while (queue.size > 0) {
          await admit(1);
          // The first run still waiting: one asked for meanwhile is open already.
          const [run] = queue;
          if (run !== undefined) await open(run);
        }
        await Promise.all(opening.values());
        return resumed;
      })();
      return started;
    },
    async ensure(run) {
      if (queue.has(run)) await open(run);
      else await opening.get(run);
    },
  };
}

/**
 * `api`, whose every call naming a run that waits in `later` (its argument after the actor) opens
 * that run first: a request before the run's turn sees it live, as it would after.
 */
export function resumingApi(api: EngineApi, later: Pick<LaterResume, "ensure">): EngineApi {
  const wrapped: Record<string, unknown> = { ...api };
  for (const name of ENGINE_API_METHODS) {
    const method = api[name] as (this: EngineApi, ...args: unknown[]) => unknown;
    if (name === "watch") {
      wrapped[name] = (actor: Actor, run: string, options?: unknown) =>
        (async function* () {
          await later.ensure(run);
          yield* method.call(api, actor, run, options) as AsyncIterable<unknown>;
        })();
      continue;
    }
    wrapped[name] = async (...args: unknown[]) => {
      if (typeof args[1] === "string") await later.ensure(args[1]);
      return method.apply(api, args);
    };
  }
  const self = wrapped as EngineApi;
  wrapped.as = (actor: Actor) => bindActor(self, actor);
  return self;
}
