// The browser sweep's Worker at CI size (test/scale/sweep/browser-worker.ts, statewalker-root
// #773): a point runs on OPFS in a dedicated Worker, its bundles built for the run by the native
// bundler (global-setup.ts; the sweep's page asks Node's esbuild the same way). The full sweep,
// measured from outside the browser: `pnpm scale:sweep:browser`.
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { BASE_SHAPE } from "../../src/core/index.ts";
import type { Bundler } from "../../src/definitions/index.ts";
import { type Mark, runInWorker, workerReady } from "../scale/sweep/browser-protocol.ts";
import { bundleKey } from "./bundle-key.ts";

// The root alone: the Worker's plumbing, within the CI test budget on OPFS.
const shape = BASE_SHAPE;

/** The modules built for the run, by input: the point's bundles. */
const bundle: Bundler = async (input) => {
  const module = inject("sweepModules")[bundleKey(input)];
  if (module === undefined) throw new Error(`no module built for ${input.entry}`);
  return module;
};

let worker: Worker;
// The setup only starts the Worker: its bundles are built for the run (#444).
beforeAll(async () => {
  const script = new Blob([inject("workerScripts").sweep], { type: "text/javascript" });
  worker = await workerReady(new Worker(URL.createObjectURL(script), { type: "module" }));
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
