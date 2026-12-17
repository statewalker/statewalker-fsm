// A runtime of the apps over a seed (statewalker-root#774): the built app with the seed's
// bundles added to its library file, and the seed's run store files loaded into the runtime's own
// store before the app is opened: copied into the Node host's home, written into OPFS by a page of
// the app's origin, or posted to the workerd, cellb or cellb-browser engine object (which then
// starts again over them), or to the run objects and the run directory of workerd-runs.

import { execFile } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { nodeRunStore } from "@statewalker/fsm.process/node";
import { build as esbuild } from "esbuild";
import type { Browser } from "playwright";
import { decodeLibrary, encodeLibrary, LIBRARY_FILE } from "../../src/library-file.ts";
import {
  prepareRuntime,
  type RuntimeInContext,
  type RuntimeName,
  startRuntime,
} from "../runtimes.ts";
import type { Seed } from "./seed.ts";
import { SEED_HOST, SEED_RUNS_HOST } from "./seed-host-entry.ts";
import { SEED_PATH } from "./seed-route.ts";
import { settle } from "./settle.ts";
import { readBatches } from "./store-transfer.ts";

/** The bytes of file content per batch sent to a page or an engine object. */
const BATCH_BYTES = 4 * 1024 * 1024;
/** The browser's seed page and its script, beside the app. */
const SEED_PAGE = "__seed.html";
const SEED_SCRIPT = "__seed.js";

const run = promisify(execFile);

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

let bundled: Promise<string> | undefined;

/** The browser's seed page's script, bundled once. */
function seedScript(): Promise<string> {
  bundled ??= esbuild({
    entryPoints: [here("./seed-page.ts")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    target: "es2022",
    conditions: ["source"],
    logLevel: "error",
  }).then((result) => result.outputFiles[0].text);
  return bundled;
}

/**
 * A copy of the built app in `app` serving the seed: its library file holds the seed's bundles
 * too, and the browser's seed page sits beside it. Resolves the copy's folder.
 */
export async function seededApp(app: string, seed: Seed): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "fsm-app-seeded-"));
  await cp(app, dir, { recursive: true });
  const bundles = decodeLibrary(await readFile(join(app, LIBRARY_FILE), "utf8"));
  const known = new Set(bundles.map((b) => b.manifest.hash));
  for (const b of seed.bundles) if (!known.has(b.manifest.hash)) bundles.push(b);
  await writeFile(join(dir, LIBRARY_FILE), encodeLibrary(bundles));
  await writeFile(join(dir, SEED_SCRIPT), await seedScript());
  await writeFile(
    join(dir, SEED_PAGE),
    `<!doctype html><meta charset="utf-8"><script type="module" src="${SEED_SCRIPT}"></script>`,
  );
  return dir;
}

/** The seed's files, in batches. */
const batchesOf = (seed: Seed) => readBatches(nodeRunStore(seed.dir).files, { bytes: BATCH_BYTES });

/** The runtimes whose engine is seeded through a seeding host. */
const SEED_HOSTED: RuntimeName[] = ["workerd", "workerd-runs", "cellb", "cellb-browser"];
/** The seeding host of a runtime. */
const seedHostOf = (name: RuntimeName) => (name === "workerd-runs" ? SEED_RUNS_HOST : SEED_HOST);

/**
 * Prepares `startSeededRuntime(name, app, …)` in a suite's setup (`prepareRuntime` with the
 * seeding host), so that the suite's first test does not pay for building or starting it.
 */
export async function prepareSeededRuntime(
  name: RuntimeName,
  app: string,
  browser: Browser,
): Promise<void> {
  if (SEED_HOSTED.includes(name))
    await prepareRuntime(name, app, { workerdHost: seedHostOf(name), browser });
}

/**
 * Starts `name`'s engine over the seeded app `app` (seededApp), with the seed's runs in its
 * store, and the test's context of `browser`, which the app is then opened in. The browser's runs
 * are written into that context's OPFS.
 */
export async function startSeededRuntime(
  name: RuntimeName,
  app: string,
  seed: Seed,
  browser: Browser,
  options: {
    /**
     * Browser: waits for the browser to settle after seeding (settle.ts). The full-size scale
     * runs ask for it; CI-size tests, whose seed is small, do not (#264).
     */
    settle?: boolean;
    /** workerd: the isolates' V8 inspector port (`RuntimeOptions.inspectorPort`). */
    inspectorPort?: number;
    /** workerd: the host's archive in a local R2 bucket (`RuntimeOptions.archiveBucket`). */
    archiveBucket?: boolean;
  } = {},
): Promise<RuntimeInContext> {
  if (name === "node") {
    return startRuntime(name, app, {
      browser,
      // The system's cp: Node's fs.cp took 7 min for the 10,000 runs' files, cp -R about 2.
      home: async (home) => {
        await run("cp", ["-R", `${seed.dir}/.`, home]);
      },
    });
  }
  if (SEED_HOSTED.includes(name)) {
    const runtime = await startRuntime(name, app, {
      workerdHost: seedHostOf(name),
      browser,
      // A seeded app's runtime starts once: no spare behind it (statewalker/cellb.dev#491).
      spare: false,
      ...(options.inspectorPort ? { inspectorPort: options.inspectorPort } : {}),
      ...(options.archiveBucket ? { archiveBucket: true } : {}),
    });
    // cellb-browser's host is reached from its tab only; the others' at their address.
    const post =
      runtime.post?.bind(runtime) ??
      (async (path: string, body: string) => {
        // A connection of its own per batch: a kept-alive one workerd closed after a long batch
        // failed the next post with EPIPE (the run objects' host, statewalker-fsm#392).
        const response = await fetch(new URL(path, runtime.url), {
          method: "POST",
          body,
          headers: { connection: "close" },
        });
        return { status: response.status, text: await response.text() };
      });
    for await (const batch of batchesOf(seed)) {
      const { status, text } = await post(SEED_PATH, batch);
      if (status < 200 || status >= 300) throw new Error(`seeding ${name}: ${status} ${text}`);
    }
    await runtime.restart();
    return runtime;
  }
  const runtime = await startRuntime(name, app, { browser });
  const page = await runtime.context.newPage();
  try {
    await page.goto(new URL(SEED_PAGE, runtime.url).href);
    await page.waitForFunction(() => "seedBatch" in globalThis);
    for await (const batch of batchesOf(seed)) {
      await page.evaluate(
        (b) => (globalThis as unknown as { seedBatch(b: string): Promise<number> }).seedBatch(b),
        batch,
      );
    }
  } finally {
    await page.close();
  }
  if (!options.settle) return runtime;
  // The first page after the seed page closes is slow to open: not the app's time (#264).
  const opened = await settle(async () => {
    const begin = performance.now();
    const probe = await runtime.context.newPage();
    try {
      await probe.goto(new URL(SEED_PAGE, runtime.url).href);
    } finally {
      await probe.close();
    }
    return performance.now() - begin;
  });
  if (!opened.settled) console.warn(`the browser did not settle after seeding: ${opened.probes}`);
  return runtime;
}

/** Removes a seeded app's copy. */
export const removeSeededApp = (dir: string) => rm(dir, { recursive: true, force: true });
