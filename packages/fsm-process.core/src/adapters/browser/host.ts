// The browser engine host (statewalker/statewalker-fsm#172): what a page Worker runs to host the
// engine, and the one owner of that set-up. OPFS holds the runs, the page-lifetime clock times
// them, and one Web Lock per run says which tab advances it. At start it publishes the library
// and resumes the runs an earlier page load left running (`resumeRunning`); a run another tab
// holds is left to it. An app adds what it serves on top: its extensions here, its ports after.
import {
  type AccessPolicy,
  type Actor,
  type AgentStates,
  type Clock,
  createEngine,
  type Engine,
  type Extension,
  filesProcessLibrary,
  type ProcessLoader,
  type RunHandle,
  type RunLock,
  RunLockedError,
  type RunStore,
  singleUserPolicy,
  systemClock,
} from "../../core/index.ts";
import {
  createEngineApi,
  type EngineApi,
  type ResumedRuns,
  resumeRunning,
} from "../../debug/index.ts";
import type { ProcessBundle } from "../../definitions/index.ts";
import { createHistory, type History } from "../../history/index.ts";
import { webrunVcs } from "../vcs/index.ts";
import { opfsRunStore } from "./opfs.ts";
import { webLocksRunLock } from "./web-locks.ts";

export type BrowserEngineHostOptions = {
  /** Who acts through this host: the publisher of the library, the resumer of the runs. */
  actor: Actor;
  /** The access policy; `singleUserPolicy(actor)` when absent. */
  policy?: AccessPolicy;
  /** Published at start, before the runs are resumed. */
  bundles?: ProcessBundle[] | Promise<ProcessBundle[]>;
  /** The app's engine extensions, beside the history's. */
  extensions?: Extension[];
  /** The run store; the origin's OPFS when absent. */
  runStore?: RunStore;
  /** The run lock; one Web Lock per run when absent. */
  lock?: RunLock;
  /** The clock; the page-lifetime system clock when absent. */
  clock?: Clock;
  /**
   * The agent states of the engine (`createAgents`), made from the host's process loader, which
   * the scripted adapter takes to find a bundle's `scripted/` stand-ins. Without them, an agent
   * state fails its `agent` check.
   */
  agents?: (loader: ProcessLoader) => AgentStates;
};

export type BrowserEngineHost = {
  /** The engine API: starts and resumes take the run's lease and give it back when it ends. */
  readonly api: EngineApi;
  readonly engine: Engine;
  readonly history: History;
  /** What the start did with the runs an earlier page load left running. */
  readonly resumed: ResumedRuns;
};

/**
 * Hosts the engine in a browser Worker: the library published, the left-running runs resumed.
 * Resolves once both are done; a run not resumed for another reason than its lease is warned of.
 */
export async function createBrowserEngineHost(
  options: BrowserEngineHostOptions,
): Promise<BrowserEngineHost> {
  const { actor } = options;
  const runStore = options.runStore ?? (await opfsRunStore());
  const library = filesProcessLibrary(runStore.files);
  // No reflog: OPFS has no append, so each ref update would rewrite the whole reflog.
  const history = createHistory(runStore, { vcs: webrunVcs({ reflog: false }) });
  const engine = createEngine({
    runStore,
    clock: options.clock ?? systemClock(),
    loader: library.loader,
    policy: options.policy ?? singleUserPolicy(actor),
    extensions: [history.extension, ...(options.extensions ?? [])],
    ...(options.agents ? { agents: options.agents(library.loader) } : {}),
  });
  const locks = options.lock ?? webLocksRunLock();

  /**
   * One engine advances a run at a time: `body` starts or resumes the run once its lease is taken
   * here, and the lease is released when the run ends, or at once when `body` fails. A run
   * another tab holds is refused.
   */
  async function leased(run: string, body: () => Promise<RunHandle>): Promise<RunHandle> {
    const lease = await locks.acquire(run);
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
  const resumed = await resumeRunning(api, actor);
  for (const { run, error } of resumed.failed) console.warn(`run ${run} was not resumed`, error);
  return { api, engine, history, resumed };
}
