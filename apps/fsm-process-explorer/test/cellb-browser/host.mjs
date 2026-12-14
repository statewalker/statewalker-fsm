// The `cellb-browser` runtime's host tab (test/cellb-browser.ts): registers CellB's router as the
// origin's ServiceWorker and runs the project (`cellb build`'s folder, under /__cellb/project/) in
// a shard worker of this tab. The test drives it through `globalThis.cellbHost`; `data-ready` (or
// `data-error`) on the body says when the project answers.
import { joinProjectShards } from "@statewalker/cellb/tabs";
import { PROJECT_NAME, SITE, TAB_FILES, tabPath } from "./site.ts";

const PROJECT = SITE.project;
/**
 * A path the project answers once it runs: the host's engine file, which the page names
 * (`data-ready`, from fsm-process.core's ENGINE_FILE).
 */
const READY = document.body.dataset.readyPath;

async function serviceWorker() {
  await navigator.serviceWorker.register(SITE.serviceWorker, { type: "module", scope: "/" });
  const registration = await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) {
    await new Promise((done) =>
      navigator.serviceWorker.addEventListener("controllerchange", done, { once: true }),
    );
  }
  return registration.active;
}

const file = async (path) => {
  const response = await fetch(`${PROJECT}${path}`);
  if (!response.ok) throw new Error(`${PROJECT}${path}: ${response.status}`);
  return response;
};

/** The built project: its configuration, its Worker and its assets. */
async function readProject() {
  const manifest = await (await file("cellb.json")).json();
  const config = await (await file("wrangler.json")).json();
  const bundle = await (await file(manifest.main ?? "worker.js")).text();
  const assetFiles = new Map();
  await Promise.all(
    manifest.assets.map(async (path) => {
      const at = path.startsWith("/") ? path : `/${path}`;
      assetFiles.set(at, new Uint8Array(await (await file(`assets${at}`)).arrayBuffer()));
    }),
  );
  return { config, code: { bundle }, assetFiles };
}

let project;
let tabs;

/** Runs the project's one shard in this tab, and waits until it answers. */
async function join() {
  tabs = await joinProjectShards({
    name: PROJECT_NAME,
    shards: 1,
    spawn: () => new Worker(tabPath(TAB_FILES.shard), { type: "module" }),
    ...project,
    serviceWorker,
  });
  for (;;) {
    const response = await fetch(READY).catch(() => undefined);
    if (response?.ok) return;
    await new Promise((done) => setTimeout(done, 10));
  }
}

globalThis.cellbHost = {
  /** Closes the project (its objects, its sockets) and runs it again on the same cells. */
  async restart() {
    await tabs?.close();
    await join();
  },
  /** Closes the project. */
  async close() {
    await tabs?.close();
    tabs = undefined;
  },
};

try {
  await serviceWorker();
  project = await readProject();
  await join();
  document.body.dataset.ready = "true";
} catch (error) {
  document.body.dataset.error = String(error?.stack ?? error);
}
