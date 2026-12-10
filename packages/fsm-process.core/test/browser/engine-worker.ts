// A browser host, as an app would write it: the engine in a page Worker on OPFS, the page-lifetime
// clock, views served to the page over MessageChannels. The test page asks it to start a process
// ({ start: library }), and it answers { run } then { ended: { run, status } }.
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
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
  webrunVcs,
} from "../../src/index.ts";

const user = { kind: "person" as const, id: "me" };
const ready = esbuild.initialize({ wasmURL, worker: false });

self.onmessage = async (event: MessageEvent) => {
  const { start, dir } = event.data as { start?: Record<string, string>; dir?: string };
  if (!start) return;
  await ready;
  const built = await buildLibrary(start, { bundler: esbuildBundler(esbuild) });
  if (!built.valid) throw new Error(JSON.stringify(built.issues));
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
  const run = await engine.start({ process: built.bundles[0].manifest.hash, actor: user });
  self.postMessage({ run: run.id });
  const end = await run.finished;
  self.postMessage({ ended: { run: run.id, status: end.status } });
};
