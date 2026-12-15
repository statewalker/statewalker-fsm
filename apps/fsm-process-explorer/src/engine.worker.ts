// The engine of the explorer, in a page Worker: the browser engine host (OPFS, the page-lifetime
// clock, one Web Lock per run; the sample library published at start and the runs an earlier page
// load left running resumed). The page reaches the explorer (connectExplorer) and each run's state
// views and file transfers (connectViews) over MessagePorts it posts here. Agent states play the
// processes' scripted stand-ins (`scripted/`): no agent CLI runs in a browser.
import {
  type Actor,
  createAgents,
  createBrowserEngineHost,
  createExplorer,
  createStateViews,
  requestSurfaces,
  scriptedAdapter,
  serveExplorer,
  serveViews,
} from "@statewalker/fsm-process.core";
import { bufferedSource } from "./buffered-source.ts";
import { fetchLibrary } from "./library-file.ts";

/** The one person of a local explorer. */
const me: Actor = { kind: "person", id: "me" };
/** The page's requests, kept until the engine serves them. */
const requests = bufferedSource(self);

const started = (async () => {
  const views = createStateViews({ surfaces: requestSurfaces });
  const { api, engine, history } = await createBrowserEngineHost({
    actor: me,
    bundles: fetchLibrary(self.location.href),
    extensions: [views.extension],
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
})();
started.catch((error) => console.error("the engine did not start", error));
