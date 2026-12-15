// The browser engine host (statewalker/statewalker-fsm#172): what a page Worker runs to host the
// engine (its API, publish and resume are debug's `hostEngine`, shared with the Durable Object
// hosting a whole engine). OPFS holds the runs, the page-lifetime clock times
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
  type RunLock,
  type RunStore,
  singleUserPolicy,
  systemClock,
} from "../../core/index.ts";
import { type EngineApi, hostEngine, type ResumedRuns } from "../../debug/index.ts";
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
  const history = createHistory(runStore, {
    vcs: webrunVcs({ reflog: false }),
    // The run index is read at start, while the library comes: the page's first explorer ask
    // finds it read (statewalker-fsm#256). Other tabs may write it: it stays revalidated.
    runIndex: { warm: true },
  });
  const engine = createEngine({
    runStore,
    clock: options.clock ?? systemClock(),
    loader: library.loader,
    policy: options.policy ?? singleUserPolicy(actor),
    extensions: [history.extension, ...(options.extensions ?? [])],
    ...(options.agents ? { agents: options.agents(library.loader) } : {}),
  });
  const { api, resumed } = await hostEngine({
    engine,
    history,
    library,
    lock: options.lock ?? webLocksRunLock(),
    actor,
    ...(options.bundles ? { bundles: options.bundles } : {}),
  });
  return { api, engine, history, resumed };
}
