// A browser host, as an app would write it: the engine in a page Worker on OPFS, the page-lifetime
// clock, views served to the page over MessageChannels. The test page asks it to start a process
// ({ start: true }) of the library it was given first ({ prepare: library }, answered
// { ready: true } once built), and it answers { run } then { ended: { run, status } }.
import {
  buildLibrary,
  createEngine,
  createHistory,
  createStateViews,
  esbuildBundler,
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
import { esbuildReady } from "./esbuild-ready.ts";

const user = { kind: "person" as const, id: "me" };

let built: Awaited<ReturnType<typeof buildLibrary>> | undefined;

self.onmessage = async (event: MessageEvent) => {
  const { prepare, start, dir } = event.data as {
    prepare?: Record<string, string>;
    start?: boolean;
    dir?: string;
  };
  if (prepare) {
    built = await buildLibrary(prepare, { bundler: esbuildBundler(await esbuildReady()) });
    if (!built.valid) throw new Error(JSON.stringify(built.issues));
    self.postMessage({ ready: true });
  }
  if (!start || !built) return;
  const bundles = new Map<string, ProcessBundle>(built.bundles.map((b) => [b.manifest.hash, b]));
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
  const run = await engine.start({ process: built.bundles[0].manifest.hash, actor: user, runId });
  self.postMessage({ run: run.id, locked: (await webLocksRunLock().acquire(runId)) === undefined });
  const end = await run.finished;
  await lease.release();
  self.postMessage({ ended: { run: run.id, status: end.status } });
};
