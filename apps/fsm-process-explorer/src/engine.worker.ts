// The engine of the explorer, in a page Worker (statewalker-root#665's browser host): runs on
// OPFS, the page-lifetime clock and one Web Lock per run; the sample library is published at
// start. The page reaches it over MessagePorts it posts here:
//   { "fsm-process": "explorer" }      ports[0]: the explorer's surfaces (createExplorer)
//   { "fsm-process": "views", run }    ports[0]: a run's state views, then its file transfers
import {
  type Actor,
  createEngine,
  createEngineApi,
  createExplorer,
  createHistory,
  createStateViews,
  filesProcessLibrary,
  opfsRunStore,
  type ProcessBundle,
  requestSurfaces,
  serveFileTransfers,
  singleUserPolicy,
  systemClock,
  webLocksRunLock,
  webrunVcs,
} from "@statewalker/fsm-process.core";

/** The one person of a local explorer. */
const me: Actor = { kind: "person", id: "me" };

const ready = (async () => {
  const runStore = await opfsRunStore();
  const library = filesProcessLibrary(runStore.files);
  const history = createHistory(runStore, { vcs: webrunVcs() });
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
  const url = new URL("./library.json", self.location.href);
  const bundles = (await (await fetch(url)).json()) as ProcessBundle[];
  await api.publish(me, bundles);
  return { api, engine, history, views, explorer: createExplorer({ api, engine }) };
})();

type Request = { "fsm-process"?: string; run?: unknown };

self.addEventListener("message", async (event: MessageEvent) => {
  const data = event.data as Request | undefined;
  const port = event.ports[0];
  if (!port || !data) return;
  const host = await ready;
  if (data["fsm-process"] === "explorer") {
    host.explorer.connect(me, port);
  } else if (data["fsm-process"] === "views" && typeof data.run === "string") {
    const run = data.run;
    try {
      // The views listen first: a port started earlier would drop the page's hello.
      await host.views.connect(run, me, port);
      serveFileTransfers(port, {
        files: { openFile: host.history.openFile, uploadFile: host.engine.uploadFile },
        actor: me,
        run,
        addressOf: (surface) => host.views.addressOf(run, surface),
      });
    } catch {
      port.close();
    }
  }
});
