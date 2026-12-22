// What every single-engine host sets up over its engine (statewalker/statewalker-root#768): the
// engine API whose starts and resumes take the run's lease from the host's run lock and give it
// back when the run ends, the library published, and the runs left running resumed. The browser's
// page Worker (adapters/browser) and the Durable Object hosting a whole engine (durable-object's
// EngineObject) are such hosts; each makes its own engine (store, clock, loader) first.
import {
  type Actor,
  type Engine,
  type ProcessBundle,
  type ProcessLibrary,
  type RunHandle,
  type RunLock,
  RunLockedError,
} from "../core/index.ts";
import type { History } from "../history/index.ts";
import { createEngineApi, type EngineApi } from "./engine-api.ts";
import type { QueryFactsOptions } from "./query-facts.ts";
import { type ResumedRuns, resumeRunning } from "./resume-running.ts";

export type EngineHostOptions = {
  engine: Engine;
  history: History;
  library: ProcessLibrary;
  /** Which host advances a run: a run another host holds is refused (`RunLockedError`). */
  lock: RunLock;
  /** Who publishes the library and resumes the runs. */
  actor: Actor;
  /** Published before the runs are resumed. */
  bundles?: ProcessBundle[] | Promise<ProcessBundle[]>;
  /** The facts kept between history queries: their budget (`EngineApiOptions.queryFacts`). */
  queryFacts?: QueryFactsOptions;
  /**
   * Whether the start resumes the runs left running (default true). A host that opens them over
   * its events (`resumeLater`, statewalker-fsm#522) passes false: `resumed` is then empty.
   */
  resume?: boolean;
};

export type EngineHost = {
  readonly api: EngineApi;
  /** What the start did with the runs left running (nothing, with `resume: false`). */
  readonly resumed: ResumedRuns;
};

/** Sets up the engine API over a host's engine, publishes the library, resumes the runs (`resume`). */
export async function hostEngine(options: EngineHostOptions): Promise<EngineHost> {
  const { engine, history, library, lock, actor } = options;

  /**
   * One engine advances a run at a time: `body` starts or resumes the run once its lease is taken
   * here, and the lease is released when the run ends, or at once when `body` fails.
   */
  async function leased(run: string, body: () => Promise<RunHandle>): Promise<RunHandle> {
    const lease = await lock.acquire(run);
    if (!lease) throw new RunLockedError(run);
    try {
      const handle = await body();
      const release = () => void lease.release();
      handle.finished.then(release, release);
      return handle;
    } catch (error) {
      await lease.release();
      throw error;
    }
  }

  const api = createEngineApi({
    engine,
    history,
    library,
    ...(options.queryFacts ? { queryFacts: options.queryFacts } : {}),
    start: (starter, request) => {
      const runId = request.runId ?? crypto.randomUUID();
      return leased(runId, () =>
        engine.start({
          process: request.hash,
          actor: starter,
          runId,
          ...(request.parameters ? { parameters: request.parameters } : {}),
          ...(request.paused ? { paused: true } : {}),
        }),
      );
    },
    resume: (_actor, run, { paused, prepare }) =>
      leased(run, async () => {
        await prepare();
        return history.resume(run, { paused: paused === true });
      }),
  });

  const bundles = await options.bundles;
  if (bundles?.length) await api.publish(actor, bundles);
  if (options.resume === false) return { api, resumed: { opened: [], locked: [], failed: [] } };
  const resumed = await resumeRunning(api, actor);
  for (const { run, error } of resumed.failed) console.warn(`run ${run} was not resumed`, error);
  return { api, resumed };
}
