// The engine of the explorer, in a page Worker (statewalker-root#665's browser host): runs on
// OPFS, the page-lifetime clock and one Web Lock per run; the sample library is published at
// start, and the runs an earlier page load left running are resumed. The page reaches the
// explorer (connectExplorer) and each run's state views and file transfers (connectViews) over
// MessagePorts it posts here.
import {
  type Actor,
  createEngine,
  createEngineApi,
  createExplorer,
  createHistory,
  createStateViews,
  filesProcessLibrary,
  opfsRunStore,
  type RunHandle,
  RunLockedError,
  requestSurfaces,
  resumeRunning,
  serveExplorer,
  serveViews,
  singleUserPolicy,
  systemClock,
  webLocksRunLock,
  webrunVcs,
} from "@statewalker/fsm-process.core";
import { bufferedSource } from "./buffered-source.ts";
import { decodeLibrary, LIBRARY_FILE } from "./library-file.ts";

/** The one person of a local explorer. */
const me: Actor = { kind: "person", id: "me" };
/** The page's requests, kept until the engine serves them. */
const requests = bufferedSource(self);

const started = (async () => {
  const runStore = await opfsRunStore();
  const library = filesProcessLibrary(runStore.files);
  // No reflog: OPFS has no append, so each ref update would rewrite the whole reflog.
  const history = createHistory(runStore, { vcs: webrunVcs({ reflog: false }) });
  const views = createStateViews({ surfaces: requestSurfaces });
  const engine = createEngine({
    runStore,
    clock: systemClock(),
    loader: library.loader,
    policy: singleUserPolicy(me),
    extensions: [history.extension, views.extension],
  });
  const locks = webLocksRunLock();
  /**
   * One engine advances a run at a time: `body` starts or resumes the run once its Web Lock is
   * taken here, and the lock is released when the run ends. A run another tab holds is refused.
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
  // The runs an earlier page load left running are advanced again here, unless another tab does.
  const resumed = await resumeRunning(api, me);
  for (const { run, error } of resumed.failed) console.warn(`run ${run} was not resumed`, error);
  serveExplorer(requests, createExplorer({ api, engine }), me);
  serveViews(requests, views, me, {
    files: { openFile: history.openFile, uploadFile: engine.uploadFile },
  });
})();
started.catch((error) => console.error("the engine did not start", error));
