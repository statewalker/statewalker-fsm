// The engine of the explorer, in a page Worker (statewalker-root#665's browser host): runs on
// OPFS, the page-lifetime clock and one Web Lock per run; the sample library is published at
// start. The page reaches the explorer (connectExplorer) and each run's state views and file
// transfers (connectViews) over MessagePorts it posts here.
import {
  type Actor,
  createEngine,
  createEngineApi,
  createExplorer,
  createHistory,
  createStateViews,
  filesProcessLibrary,
  opfsRunStore,
  requestSurfaces,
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
  const api = createEngineApi({
    engine,
    history,
    library,
    // One engine advances a run at a time: the run's Web Lock is taken before it starts.
    async start(actor, request) {
      const runId = request.runId ?? crypto.randomUUID();
      const lease = await locks.acquire(runId);
      if (!lease) throw new Error(`run ${runId} is advanced in another tab`);
      try {
        const run = await engine.start({
          process: request.hash,
          actor,
          runId,
          ...(request.parameters ? { parameters: request.parameters } : {}),
          ...(request.paused ? { paused: true } : {}),
        });
        const release = () => void lease.release();
        run.finished.then(release, release);
        return run;
      } catch (error) {
        await lease.release();
        throw error;
      }
    },
  });
  const response = await fetch(new URL(LIBRARY_FILE, self.location.href));
  await api.publish(me, decodeLibrary(await response.text()));
  serveExplorer(requests, createExplorer({ api, engine }), me);
  serveViews(requests, views, me, {
    files: { openFile: history.openFile, uploadFile: engine.uploadFile },
  });
})();
started.catch((error) => console.error("the engine did not start", error));
