// The browser sweep's Worker at CI size (test/scale/sweep/browser-worker.ts, statewalker-root
// #773): a point runs on OPFS in a dedicated Worker, its bundles built by esbuild-wasm here (the
// sweep's page asks Node's esbuild). The full sweep, measured from outside the browser:
// `pnpm scale:sweep:browser`.
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { shapeLibrary } from "../../src/conformance/index.ts";
import { BASE_SHAPE } from "../../src/core/index.ts";
import { type Bundler, buildLibrary, esbuildBundler } from "../../src/definitions/index.ts";
import { type Mark, runInWorker, workerReady } from "../scale/sweep/browser-protocol.ts";

// The root alone: the Worker's plumbing, within the CI test budget on OPFS.
const shape = BASE_SHAPE;

/** esbuild-wasm, its bundles kept by input: the point's build is warmed before the test. */
function memoBundler(bundler: Bundler): Bundler {
  const built = new Map<string, Promise<string>>();
  return (input) => {
    const key = JSON.stringify(input);
    if (!built.has(key)) built.set(key, bundler(input));
    return built.get(key) as Promise<string>;
  };
}

let worker: Worker;
let bundle: Bundler;
beforeAll(async () => {
  // Loading the Worker's modules (the dev server compiles them, about 1 s) is not the point's.
  // It runs while esbuild starts and builds: one after the other, the file's hooks took 2.9 s on
  // a GitHub runner, close to the 3 s limit, and over it under load.
  const ready = workerReady(
    new Worker(new URL("../scale/sweep/browser-worker.ts", import.meta.url), { type: "module" }),
  );
  ready.catch(() => {});
  await esbuild.initialize({ wasmURL, worker: false });
  // Building the point's library is the bundler's work, not the Worker's: done once here.
  bundle = memoBundler(esbuildBundler(esbuild));
  await buildLibrary(shapeLibrary(shape.depth), { bundler: bundle });
  worker = await ready;
});
afterAll(() => worker?.terminate());

describe("the browser sweep's Worker", () => {
  it("runs a point on OPFS, marking where its CPU time is read", async () => {
    const marks: Mark[] = [];
    const result = await runInWorker(
      worker,
      { shape, dir: "scale-sweep-ci" },
      {
        bundle,
        mark: async (name) => {
          marks.push(name);
        },
      },
    );
    if (!("measures" in result)) throw new Error(JSON.stringify(result));
    expect(result.measures.instances).toBe(1);
    expect(result.measures.entries).toBeGreaterThan(0);
    expect(marks).toEqual(["begin", "end"]);
  });
});
