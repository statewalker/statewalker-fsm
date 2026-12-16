// A browser host, as an app would write it: the engine in a page Worker on OPFS, the page-lifetime
// clock, views served to the page over MessageChannels. The test page asks it to start a process
// ({ start: true }) of the library it was given first ({ bundles }, built outside the Worker:
// global-setup.ts), and it answers { run } then { ended: { run, status } }.
import {
  createEngine,
  createHistory,
  createStateViews,
  importLoader,
  opfsRunStore,
  type ProcessBundle,
  requestSurfaces,
  serveViews,
  singleUserPolicy,
  systemClock,
  webLocksRunLock,
  webrunVcs,
} from "../../src/index.ts";

const user = { kind: "person" as const, id: "me" };

let given: ProcessBundle[] | undefined;

self.onmessage = async (event: MessageEvent) => {
  const { library, start, dir } = event.data as {
    library?: ProcessBundle[];
    start?: boolean;
    dir?: string;
  };
  if (library) {
    given = library;
    self.postMessage({ ready: true });
  }
  if (!start || !given) return;
  const first = given[0];
  const bundles = new Map<string, ProcessBundle>(given.map((b) => [b.manifest.hash, b]));
  let root = await navigator.storage.getDirectory();
  if (dir) {
    await root.removeEntry(dir, { recursive: true }).catch(() => {});
    root = await root.getDirectoryHandle(dir, { create: true });
  }
  const runStore = await opfsRunStore({ root });
  const history = createHistory(runStore, { vcs: webrunVcs() });
  const views = createStateViews({ surfaces: requestSurfaces });
  const engine = createEngine({
    runStore,
    clock: systemClock(),
    loader: importLoader(async (hash) => bundles.get(hash)),
    policy: singleUserPolicy(user),
    extensions: [history.extension, views.extension],
  });
  serveViews(self, views, user);
  // One engine advances a run at a time: the host takes the run's Web Lock before it starts.
  const runId = crypto.randomUUID();
  const lease = await webLocksRunLock().acquire(runId);
  if (!lease) throw new Error(`run ${runId} is locked`);
  const run = await engine.start({ process: first.manifest.hash, actor: user, runId });
  self.postMessage({ run: run.id, locked: (await webLocksRunLock().acquire(runId)) === undefined });
  const end = await run.finished;
  await lease.release();
  self.postMessage({ ended: { run: run.id, status: end.status } });
};
