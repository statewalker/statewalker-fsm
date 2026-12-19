// The engine API spanning objects (statewalker/statewalker-root#770): one engine API over a
// federation of engines, each holding one run (a run object, `RunObject`), beside a run directory
// holding what spans runs (the process library and the run index). It is the one module that
// knows which object answers which call:
//
// - cross-run calls (`publish`, `processes`, `definition` of a published process, `runs`) are the
//   directory's;
// - a run's own calls (`run`, `instances`, `stateData`, `answer`, `cancel`, `history`, Run control,
//   Debug sessions…) go to the engine API of the object holding the run, as they are;
// - `start` names the new run first and asks its object to start it;
// - Restart from here makes the alternative in its own object (`restart`).
//
// A Debug session lives in its run's object: the federation's session id is `<run>:<session>`
// (a run id never holds a colon), so the calls on a session find their object without a table.
// Every call keeps its actor; each object checks the access policy itself.
import { type Actor, isRunId, RunIdError } from "../core/index.ts";
import {
  type ActorApi,
  ENGINE_API_METHODS,
  type EngineApi,
  type RestartRequest,
  type RunInfo,
} from "./engine-api.ts";
import type { DebugSessionView } from "./sessions.ts";

/** What the run directory answers: the calls that span runs. */
export type FederatedDirectory = Pick<EngineApi, "publish" | "processes" | "definition" | "runs">;

export type FederatedApiOptions = {
  /** The run directory's engine API (only its cross-run calls are made). */
  directory: FederatedDirectory;
  /**
   * The engine API of the object that holds `run`, or will hold it once started. Each object's
   * API answers for its one run.
   */
  runOf(run: string): EngineApi;
  /** A new run's id, when a start or a restart names none (`crypto.randomUUID()` by default). */
  newRunId?(): string;
  /**
   * Restart from here across objects: the alternative `request.runId` of `run`, made in its own
   * object. Without it, Restart from here is refused (an alternative made in the original's
   * object would put two runs in one object).
   */
  restart?(
    actor: Actor,
    run: string,
    request: RestartRequest & { runId: string },
  ): Promise<RunInfo>;
};

/** The separator of a federated session id: `<run>:<session>`. */
const SESSION = ":";

/** A federated session id for a session `id` of `run`'s object. */
export const federatedSession = (run: string, id: string) => `${run}${SESSION}${id}`;

/** The run and the object's own session id of a federated session id. */
export function sessionOf(federated: string): { run: string; id: string } {
  const at = typeof federated === "string" ? federated.indexOf(SESSION) : -1;
  const run = at > 0 ? federated.slice(0, at) : "";
  if (!isRunId(run)) throw new RangeError(`${JSON.stringify(federated)} is not a session id`);
  return { run, id: federated.slice(at + 1) };
}

const withSession = (view: DebugSessionView): DebugSessionView => ({
  ...view,
  id: federatedSession(view.run, view.id),
});

/**
 * The run index's entry of a run as the federation shows it: every running run is advanced by its
 * own object (which resumes it whenever it loads), so a run is live while it runs.
 */
const federatedInfo = (info: RunInfo): RunInfo => ({ ...info, live: info.status === "running" });

/** The engine API over a run directory and one object per run. */
export function federatedEngineApi(options: FederatedApiOptions): EngineApi {
  const { directory, runOf } = options;
  const newRunId = options.newRunId ?? (() => crypto.randomUUID());
  const named = (runId: string | undefined) => {
    const run = runId ?? newRunId();
    if (!isRunId(run)) throw new RunIdError(run, "is not a valid run id");
    return run;
  };
  /** The engine API of `run`'s object; an id that is no run id never names an object. */
  const objectOf = (run: string) => {
    if (!isRunId(run)) throw new RangeError(`${JSON.stringify(run)} is not a run id`);
    return runOf(run);
  };
  const api: Omit<EngineApi, "as"> = {
    publish: (actor, bundles) => directory.publish(actor, bundles),
    processes: (actor) => directory.processes(actor),
    definition: async (actor, process, definitionOptions) =>
      definitionOptions?.run
        ? objectOf(definitionOptions.run).definition(actor, process, definitionOptions)
        : directory.definition(actor, process),
    async runs(actor, query) {
      return (await directory.runs(actor, query)).map(federatedInfo);
    },
    async start(actor, request) {
      const runId = named(request.runId);
      return objectOf(runId).start(actor, { ...request, runId });
    },
    run: async (actor, run) => objectOf(run).run(actor, run),
    open: async (actor, run, o) => objectOf(run).open(actor, run, o),
    history: async (actor, run, q) => objectOf(run).history(actor, run, q),
    instances: async (actor, run) => objectOf(run).instances(actor, run),
    runTree: async (actor, run, o) => objectOf(run).runTree(actor, run, o),
    instanceIndex: async (actor, run, o) => objectOf(run).instanceIndex(actor, run, o),
    control: async (actor, run) => objectOf(run).control(actor, run),
    pause: async (actor, run) => objectOf(run).pause(actor, run),
    continue: async (actor, run) => objectOf(run).continue(actor, run),
    step: async (actor, run, r) => objectOf(run).step(actor, run, r),
    stateData: async (actor, run) => objectOf(run).stateData(actor, run),
    answer: async (actor, run, address, write, o) =>
      objectOf(run).answer(actor, run, address, write, o),
    force: async (actor, run, r) => objectOf(run).force(actor, run, r),
    fireNow: async (actor, run, r) => objectOf(run).fireNow(actor, run, r),
    move: async (actor, run, r) => objectOf(run).move(actor, run, r),
    edit: async (actor, run, r) => objectOf(run).edit(actor, run, r),
    setBreakpoints: async (actor, run, b) => objectOf(run).setBreakpoints(actor, run, b),
    files: async (actor, run, instance) => objectOf(run).files(actor, run, instance),
    readFile: async (actor, run, instance, path, o) =>
      objectOf(run).readFile(actor, run, instance, path, o),
    cancel: async (actor, run, o) => objectOf(run).cancel(actor, run, o),
    terminate: async (actor, run) => objectOf(run).terminate(actor, run),
    async *watch(actor, run, o) {
      yield* objectOf(run).watch(actor, run, o);
    },
    async attach(actor, run, changes) {
      return withSession(await objectOf(run).attach(actor, run, changes));
    },
    async session(actor, session) {
      const { run, id } = sessionOf(session);
      return withSession(await objectOf(run).session(actor, id));
    },
    async updateSession(actor, session, changes) {
      const { run, id } = sessionOf(session);
      return withSession(await objectOf(run).updateSession(actor, id, changes));
    },
    async historyWindow(actor, session) {
      const { run, id } = sessionOf(session);
      return objectOf(run).historyWindow(actor, id);
    },
    async timeline(actor, session, o) {
      const { run, id } = sessionOf(session);
      return objectOf(run).timeline(actor, id, o);
    },
    async detach(actor, session) {
      const { run, id } = sessionOf(session);
      return objectOf(run).detach(actor, id);
    },
    async restartFrom(actor, run, request) {
      if (!isRunId(run)) throw new RangeError(`${JSON.stringify(run)} is not a run id`);
      if (!options.restart) {
        throw new Error("Restart from here across objects needs the host's restart");
      }
      return options.restart(actor, run, { ...request, runId: named(request.runId) });
    },
    query: async (actor, run, q, limits) => objectOf(run).query(actor, run, q, limits),
    dryRunMigration: async (actor, run, r) => objectOf(run).dryRunMigration(actor, run, r),
    migrate: async (actor, run, r) => objectOf(run).migrate(actor, run, r),
    archive: async (actor, run) => objectOf(run).archive(actor, run),
    reload: async (actor, run) => objectOf(run).reload(actor, run),
  };
  const federated = api as EngineApi;
  federated.as = (actor) => {
    const bound: Record<string, unknown> = {};
    for (const name of ENGINE_API_METHODS) {
      const method = federated[name] as (actor: Actor, ...args: unknown[]) => unknown;
      bound[name] = (...args: unknown[]) => method(actor, ...args);
    }
    return bound as ActorApi;
  };
  return federated;
}
