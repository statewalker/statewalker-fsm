// The debugger's engine, in a page Worker (statewalker-root#665's browser host, as the explorer
// runs it): OPFS, the page-lifetime clock and one Web Lock per run; the sample library published
// at start and the runs an earlier page load left running resumed. The page reaches the
// explorer's surfaces (connectExplorer: the runs and the processes it lists as targets) and a
// debugger per target (connectDebugger: the panels' surfaces). The host set-up below repeats the
// explorer's until one shared module replaces both (statewalker/statewalker-fsm#172).
import {
  type Actor,
  createDebuggerViews,
  createEngine,
  createEngineApi,
  createExplorer,
  createHistory,
  filesProcessLibrary,
  opfsRunStore,
  type RunHandle,
  RunLockedError,
  resumeRunning,
  serveDebugger,
  serveExplorer,
  singleUserPolicy,
  systemClock,
  webLocksRunLock,
  webrunVcs,
} from "@statewalker/fsm-process.core";
import { bufferedSource } from "@statewalker/fsm-process-explorer/src/buffered-source.ts";
import { decodeLibrary, LIBRARY_FILE } from "@statewalker/fsm-process-explorer/src/library-file.ts";

/** Above this many instance tracks the timeline sums child tracks up per group. */
const MAX_TRACKS = 20;
/** The one person of a local debugger. */
const me: Actor = { kind: "person", id: "me" };
/** The page's requests, kept until the engine serves them. */
const requests = bufferedSource(self);

const started = (async () => {
  const runStore = await opfsRunStore();
  const library = filesProcessLibrary(runStore.files);
  // No reflog: OPFS has no append, so each ref update would rewrite the whole reflog.
  const history = createHistory(runStore, { vcs: webrunVcs({ reflog: false }) });
  const engine = createEngine({
    runStore,
    clock: systemClock(),
    loader: library.loader,
    policy: singleUserPolicy(me),
    extensions: [history.extension],
  });
  const locks = webLocksRunLock();
  /** One engine advances a run at a time: its Web Lock, taken before it starts or resumes. */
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
    start: (actor, request) => {
      const runId = request.runId ?? crypto.randomUUID();
      return leased(runId, () =>
        engine.start({
          process: request.hash,
          actor,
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
  const response = await fetch(new URL(LIBRARY_FILE, self.location.href));
  await api.publish(me, decodeLibrary(await response.text()));
  const resumed = await resumeRunning(api, me);
  for (const { run, error } of resumed.failed) console.warn(`run ${run} was not resumed`, error);
  serveExplorer(requests, createExplorer({ api, engine }), me);
  serveDebugger(requests, createDebuggerViews(api, { maxTracks: MAX_TRACKS }), me);
})();
started.catch((error) => console.error("the engine did not start", error));
