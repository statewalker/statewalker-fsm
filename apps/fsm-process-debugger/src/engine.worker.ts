// The debugger's engine, in a page Worker: the browser engine host, as the explorer runs it (OPFS,
// the page-lifetime clock, one Web Lock per run; the sample library published at start and the
// runs an earlier page load left running resumed). The page reaches the explorer's surfaces
// (connectExplorer: the runs and the processes it lists as targets) and a debugger per target
// (connectDebugger: the panels' surfaces) and each run's views, to answer its requests
// (connectViews).
import {
  type Actor,
  createAgents,
  createBrowserEngineHost,
  createDebuggerViews,
  createExplorer,
  createStateViews,
  requestSurfaces,
  scriptedAdapter,
  serveDebugger,
  serveExplorer,
  serveViews,
} from "@statewalker/fsm-process.core";
import { bufferedSource } from "@statewalker/fsm-process-explorer/src/buffered-source.ts";
import { fetchLibrary } from "@statewalker/fsm-process-explorer/src/library-file.ts";

/** Above this many instance tracks the timeline sums child tracks up per group. */
const MAX_TRACKS = 20;
/** The one person of a local debugger. */
const me: Actor = { kind: "person", id: "me" };
/** The page's requests, kept until the engine serves them. */
const requests = bufferedSource(self);

const started = (async () => {
  const views = createStateViews({ surfaces: requestSurfaces });
  const { api, engine, history } = await createBrowserEngineHost({
    actor: me,
    bundles: fetchLibrary(self.location.href),
    extensions: [views.extension],
    // Agent states play the processes' scripted stand-ins (`scripted/`): no agent CLI runs here.
    agents: (loader) => createAgents({ adapters: { scripted: scriptedAdapter({ loader }) } }),
  });
  serveExplorer(requests, createExplorer({ api, engine }), me);
  serveViews(requests, views, me, {
    files: {
      openFile: history.openFile,
      openArchive: history.openArchive,
      uploadFile: engine.uploadFile,
    },
  });
  serveDebugger(requests, createDebuggerViews(api, { maxTracks: MAX_TRACKS }), me);
})();
started.catch((error) => console.error("the engine did not start", error));
