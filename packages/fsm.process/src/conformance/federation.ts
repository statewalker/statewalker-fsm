// A federation in one process (statewalker/statewalker-root#770): what the run objects and the run
// directory are on workerd, without their transport. The directory's engine holds the library and
// the run index and runs nothing; each run has an engine of its own over a run store of its own,
// the run index mounted from the directory's store (as a run object mounts the directory's). The
// engine API over them is debug's `federatedEngineApi`, Restart from here bundling the original
// in its engine and unbundling it in the alternative's (debug's restart-across.ts): the engine-API
// scenarios run on it (`ScenarioHost.federated`) to show it behaves as the in-process one.

import { webrunVcs } from "../adapters/vcs/index.ts";
import {
  type Actor,
  type Engine,
  mountedRunStore,
  type ProcessLibrary,
  RUN_INDEX,
  type RunFiles,
  type RunStore,
} from "../core/index.ts";
import {
  bundleRun,
  createEngineApi,
  ENGINE_API_METHODS,
  type EngineApi,
  type EngineApiOptions,
  federatedEngineApi,
  type RestartRequest,
  restartFromBundle,
} from "../debug/index.ts";
import type { History } from "../history/index.ts";

export type LocalFederationOptions = {
  /** The directory's engine: over the directory's run store, holding the library. */
  directory: { engine: Engine; history: History };
  /** The published library, in the directory's store. */
  library: ProcessLibrary;
  /** A new, empty run store: one per run. */
  runStore(): RunStore | Promise<RunStore>;
  /** An engine with history over a run's store. */
  engineOf(store: RunStore): { engine: Engine; history: History };
  /** The host's resume of a run's engine (taking a lease), as `createEngineApi`'s. */
  resume?: (history: History) => NonNullable<EngineApiOptions["resume"]>;
};

export type LocalFederation = {
  api: EngineApi;
  /** The engines made so far, by run. */
  readonly runs: ReadonlyMap<string, Promise<{ engine: Engine; history: History }>>;
};

/** The files below `dir` of `files`, at paths relative to it. */
function filesBelow(files: RunFiles, dir: string): RunFiles {
  const inner = (path: string) => `${dir}/${path.replace(/^\/+/, "")}`.replace(/\/+$/, "");
  return {
    read: (path, options) => files.read(inner(path), options),
    write: (path, content) => files.write(inner(path), content),
    async *list(path, options) {
      if (!(await files.exists(inner(path)))) return;
      for await (const entry of files.list(inner(path), options)) {
        yield { ...entry, path: entry.path.slice(dir.length) };
      }
    },
    exists: (path) => files.exists(inner(path)),
    remove: (path) => files.remove(inner(path)),
  };
}

/** An engine API whose calls wait for `api`. */
function later(api: Promise<EngineApi>): EngineApi {
  const out: Record<string, unknown> = {};
  for (const name of ENGINE_API_METHODS) {
    out[name] =
      name === "watch"
        ? async function* (...args: unknown[]) {
            const real = await api;
            yield* (real.watch as (...a: unknown[]) => AsyncIterable<unknown>)(...args);
          }
        : async (...args: unknown[]) => {
            const real = (await api) as unknown as Record<string, (...a: unknown[]) => unknown>;
            return real[name](...args);
          };
  }
  return out as EngineApi;
}

/** The engine API over a directory's engine and one engine per run, in this process. */
export function localFederation(options: LocalFederationOptions): LocalFederation {
  const { directory, library } = options;
  const directoryApi = createEngineApi({ ...directory, library });
  // The run index, as a run object sees the directory's: flat files of one folder.
  const index = filesBelow(directory.engine.ports.runStore.files, RUN_INDEX);
  const runs = new Map<string, Promise<{ engine: Engine; history: History }>>();
  const apis = new Map<string, EngineApi>();
  const engineOf = (run: string) => {
    let made = runs.get(run);
    if (!made) {
      made = (async () =>
        options.engineOf(mountedRunStore(await options.runStore(), { [RUN_INDEX]: index })))();
      runs.set(run, made);
    }
    return made;
  };
  const runOf = (run: string): EngineApi => {
    let api = apis.get(run);
    if (!api) {
      api = later(
        engineOf(run).then(({ engine, history }) =>
          createEngineApi({
            engine,
            history,
            library,
            ...(options.resume ? { resume: options.resume(history) } : {}),
          }),
        ),
      );
      apis.set(run, api);
    }
    return api;
  };
  // Restart from here across engines: the original's bundle, unbundled in the alternative's.
  const vcs = webrunVcs({ reflog: false });
  const restart = async (actor: Actor, run: string, request: RestartRequest & { runId: string }) =>
    restartFromBundle(
      { engine: (await engineOf(request.runId)).engine, vcs, api: runOf(request.runId) },
      actor,
      run,
      async (by, original) =>
        bundleRun({ engine: (await engineOf(original)).engine, vcs }, by, original),
      request,
    );
  return { api: federatedEngineApi({ directory: directoryApi, runOf, restart }), runs };
}
