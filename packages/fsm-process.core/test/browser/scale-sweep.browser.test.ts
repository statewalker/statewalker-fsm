// The browser sweep's Worker at CI size (test/scale/sweep/browser-worker.ts, statewalker-root
// #773): a point runs on OPFS in a dedicated Worker, its bundles built by esbuild-wasm here (the
// sweep's page asks Node's esbuild). The full sweep, measured from outside the browser:
// `pnpm scale:sweep:browser`.
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BASE_SHAPE } from "../../src/core/index.ts";
import { esbuildBundler } from "../../src/definitions/index.ts";
import { type Mark, runInWorker, workerReady } from "../scale/sweep/browser-protocol.ts";

let worker: Worker;
beforeAll(async () => {
  await esbuild.initialize({ wasmURL, worker: false });
  // Loading the Worker's modules (the dev server compiles them) is not the point's.
  worker = await workerReady(
    new Worker(new URL("../scale/sweep/browser-worker.ts", import.meta.url), { type: "module" }),
  );
});
afterAll(() => worker?.terminate());

describe("the browser sweep's Worker", () => {
  it("runs a point on OPFS, marking where its CPU time is read", async () => {
    // The root alone: the Worker's plumbing, within the CI test budget on OPFS.
    const shape = BASE_SHAPE;
    const marks: Mark[] = [];
    const result = await runInWorker(
      worker,
      { shape, dir: "scale-sweep-ci" },
      {
        bundle: esbuildBundler(esbuild),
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
