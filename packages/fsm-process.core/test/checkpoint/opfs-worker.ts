// PROTOTYPE (statewalker-root#687, aspect 4): the checkpoint bench in a dedicated Worker on the
// OPFS run store (sync access handles, as the browser host runs the engine). The page posts
// `{ op, ... }` and gets one message per result, then `{ done: true }`.
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
import { opfsRunStore } from "../../src/adapters/browser/index.ts";
import { esbuildBundler } from "../../src/definitions/index.ts";
import { freshDir } from "../browser/opfs-util.ts";
import {
  type BenchHost,
  checkIdentical,
  environment,
  type Mode,
  plan,
  reload,
  runSteps,
  type Workload,
} from "./bench.ts";

let ready: Promise<void> | undefined;
let n = 0;
const stores: Array<{ close(): Promise<void> }> = [];

self.onmessage = async (event: MessageEvent) => {
  const { op, sizes, modes, workloads } = event.data as {
    op: "identical" | "bench";
    sizes: number[];
    modes: Mode[];
    workloads: Workload[];
  };
  ready ??= esbuild.initialize({ wasmURL, worker: false });
  await ready;
  const host: BenchHost = {
    bundler: esbuildBundler(esbuild),
    async runStore() {
      const store = await opfsRunStore({ root: await freshDir(`ckpt/${++n}`) });
      stores.push(store);
      return store;
    },
    now: () => performance.now(),
  };
  try {
    if (op === "identical") {
      for (const mode of modes) {
        for (const workload of workloads) {
          const r = await checkIdentical(host, mode as never, workload, 8);
          self.postMessage({ mode, workload, ...r });
        }
      }
    } else {
      for (const { workload, mode, steps } of plan(workloads, modes, sizes)) {
        {
          const env = await environment(host, workload);
          const r = await runSteps(host, env, mode, workload, steps);
          const re = mode === "none" ? {} : await reload(host, env, mode);
          self.postMessage({ ...r, ...r.repo, repo: undefined, ...re });
        }
      }
    }
  } catch (error) {
    self.postMessage({ error: `${(error as Error)?.stack ?? error}` });
  }
  for (const s of stores.splice(0)) await s.close();
  self.postMessage({ done: true });
};
