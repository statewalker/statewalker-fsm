// Runs port suite tests and engine scenarios inside a dedicated Worker, where the engine runs in
// the browser (OPFS sync access handles exist only there). The page sends `{ suite, dir }` and gets
// one `{ name, error? }` per test, then `{ done: true }`.
import * as esbuild from "esbuild-wasm";
import wasmURL from "esbuild-wasm/esbuild.wasm?url";
import { opfsRunStore } from "../../src/adapters/browser/index.ts";
import { runStoreSuite, scenarios } from "../../src/conformance/index.ts";
import { esbuildBundler } from "../../src/definitions/index.ts";
import { freshDir } from "./opfs-util.ts";

export type WorkerTestRequest = { suite: "run store" | "scenarios on OPFS"; dir: string };
export type WorkerTestResult = { name: string; error?: string } | { done: true; names: string[] };

let esbuildReady: Promise<void> | undefined;

async function tests(request: WorkerTestRequest) {
  if (request.suite === "run store") {
    return runStoreSuite.tests.map((t) => ({
      name: t.name,
      run: async () => {
        const store = await opfsRunStore({ root: await freshDir(`${request.dir}/${t.name}`) });
        try {
          await t.run({ runStore: store });
        } finally {
          await store.close();
        }
      },
    }));
  }
  esbuildReady ??= esbuild.initialize({ wasmURL, worker: false });
  await esbuildReady;
  return scenarios.map((s, i) => ({
    name: s.name,
    run: async () => {
      const stores: Array<{ close(): Promise<void> }> = [];
      try {
        await s.run({
          bundler: esbuildBundler(esbuild),
          scale: 0.1,
          runStore: async () => {
            const dir = await freshDir(`${request.dir}/${i}-${stores.length}`);
            const store = await opfsRunStore({ root: dir });
            stores.push(store);
            return store;
          },
        });
      } finally {
        for (const store of stores) await store.close();
      }
    },
  }));
}

self.onmessage = async (event: MessageEvent<WorkerTestRequest>) => {
  const list = await tests(event.data);
  for (const test of list) {
    try {
      await test.run();
      self.postMessage({ name: test.name } satisfies WorkerTestResult);
    } catch (error) {
      const e = error as Error;
      self.postMessage({ name: test.name, error: `${e?.stack ?? e}` } satisfies WorkerTestResult);
    }
  }
  self.postMessage({ done: true, names: list.map((t) => t.name) } satisfies WorkerTestResult);
};
