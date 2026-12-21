// Runs port suite tests and engine scenarios inside a dedicated Worker, where the engine runs in
// the browser (OPFS sync access handles exist only there). The page sends `{ suite, dir }` and gets
// one `{ name, error? }` per test, then `{ done: true }`.
import * as esbuild from "esbuild-wasm";
import { opfsRunStore, webWorkerLoader } from "../../src/adapters/browser/index.ts";
import { runStoreSuite, scenarios } from "../../src/conformance/index.ts";
import { scaleScenarios } from "../../src/conformance/scale-scenarios.ts";
import { CI_SCALE } from "../../src/core/index.ts";
import { esbuildBundler } from "../../src/definitions/index.ts";
import { bench } from "../checkpoint/bench.ts";
import { esbuildReady } from "./esbuild-ready.ts";
import { freshDir } from "./opfs-util.ts";
import { roundTripTests } from "./round-trip-tests.ts";

export type WorkerTestRequest = {
  suite:
    | "run store"
    | "torn lines"
    | "scenarios on OPFS"
    | "bench on OPFS"
    | "round trips"
    | "reads after appends";
  dir: string;
  /** esbuild-wasm's binary, by its absolute URL (test-worker.ts). */
  wasmURL: string;
  /** For the bench: the leaf entries of each workload. */
  steps?: number;
  /** Only the tests of these names (all when absent). */
  only?: string[];
};
export type WorkerTestResult =
  | { name: string; error?: string; detail?: unknown }
  | { done: true; names: string[] };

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
  if (request.suite === "torn lines") return tornLineTests(request.dir);
  if (request.suite === "reads after appends") return readAfterAppendTests(request.dir);
  if (request.suite === "round trips") return roundTripTests(request.dir);
  await esbuildReady(request.wasmURL);
  if (request.suite === "bench on OPFS") return benchTests(request.dir, request.steps ?? 100);
  // The scale scenario's process code awaits each of its ~1,200 file writes in turn, about 1 ms
  // apiece on OPFS: at a tenth of CI_SCALE here (its floors), within the CI test budget. Node and
  // the in-memory store run it at CI_SCALE (statewalker-root#775).
  const atScale = new Set(scaleScenarios);
  return scenarios.map((s, i) => ({
    name: s.name,
    run: async () => {
      const stores: Array<{ close(): Promise<void> }> = [];
      try {
        await s.run({
          bundler: esbuildBundler(esbuild),
          scale: atScale.has(s) ? CI_SCALE / 10 : CI_SCALE,
          // Nested Web Workers: the engine runs in this one (statewalker-fsm#115).
          budgetLoader: (bundles, budget) =>
            webWorkerLoader({ source: async (hash) => bundles.get(hash), budget }),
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

/** The checkpoint bench (test/checkpoint/bench.ts) on OPFS: each test's detail is its result. */
function benchTests(dir: string, steps: number) {
  return (["loop", "expense"] as const).map((workload) => ({
    name: workload,
    run: async () => {
      const stores: Array<{ close(): Promise<void> }> = [];
      try {
        return await bench(
          {
            bundler: esbuildBundler(esbuild),
            runStore: async () => {
              const store = await opfsRunStore({ root: await freshDir(`${dir}/${workload}`) });
              stores.push(store);
              return store;
            },
            now: () => performance.now(),
          },
          workload,
          steps,
        );
      } finally {
        for (const store of stores) await store.close();
      }
    },
  }));
}

self.onmessage = async (event: MessageEvent<WorkerTestRequest>) => {
  const only = event.data.only;
  const list: Array<{ name: string; run(): Promise<unknown> }> = (await tests(event.data)).filter(
    (test) => !only || only.includes(test.name),
  );
  for (const test of list) {
    try {
      const detail = await test.run();
      self.postMessage({ name: test.name, detail } satisfies WorkerTestResult);
    } catch (error) {
      const e = error as Error;
      self.postMessage({ name: test.name, error: `${e?.stack ?? e}` } satisfies WorkerTestResult);
    }
  }
  self.postMessage({ done: true, names: list.map((t) => t.name) } satisfies WorkerTestResult);
};

const encode = (text: string) => new TextEncoder().encode(text);

/** The torn-line repair of appends through sync access handles (the Worker's path). */
function tornLineTests(dir: string) {
  const longLine = `{"b":"${"x".repeat(70 * 1024)}`;
  const cases = [
    { name: "a torn last line is cut back", before: '{"a":1}\n{"b":', kept: '{"a":1}\n' },
    {
      name: "a torn line longer than 64 KiB is cut back",
      before: `{"a":1}\n${longLine}`,
      kept: '{"a":1}\n',
    },
    { name: "a file holding only a torn line is emptied", before: longLine, kept: "" },
    { name: "a whole last line is kept", before: '{"a":1}\n', kept: '{"a":1}\n' },
  ];
  return cases.map((c) => ({
    name: c.name,
    run: async () => {
      const store = await opfsRunStore({ root: await freshDir(`${dir}/${c.name}`) });
      try {
        await store.files.write("/log/a.jsonl", [encode(c.before)]);
        await store.append?.("/log/a.jsonl", encode('{"c":3}\n'));
        await store.append?.("/log/a.jsonl", encode('{"d":4}\n'));
        let text = "";
        for await (const bytes of store.files.read("/log/a.jsonl")) {
          text += new TextDecoder().decode(bytes);
        }
        const expected = `${c.kept}{"c":3}\n{"d":4}\n`;
        if (text !== expected) {
          throw new Error(
            `expected ${JSON.stringify(expected)}, got ${JSON.stringify(text.slice(0, 80))}… (${text.length} chars)`,
          );
        }
      } finally {
        await store.close();
      }
    },
  }));
}

/**
 * A read after exists or stats reads this store's appends made since: an append through a sync
 * access handle leaves the `File` taken before it readable, as the version before the append
 * (statewalker-fsm#484).
 */
function readAfterAppendTests(dir: string) {
  return [
    {
      name: "a read after exists or stats reads the appends made since",
      run: async () => {
        const store = await opfsRunStore({ root: await freshDir(`${dir}/appends`) });
        const files = store.files as typeof store.files & { stats(path: string): Promise<unknown> };
        const text = async () => {
          let out = "";
          for await (const bytes of store.files.read("/log/a.jsonl")) {
            out += new TextDecoder().decode(bytes);
          }
          return out;
        };
        try {
          await store.append?.("/log/a.jsonl", encode("1\n"));
          await files.exists("/log/a.jsonl");
          await store.append?.("/log/a.jsonl", encode("2\n"));
          const afterExists = await text();
          await files.stats("/log/a.jsonl");
          await store.append?.("/log/a.jsonl", encode("3\n"));
          const afterStats = await text();
          // An exists racing the append: what it takes must not answer the read after it.
          await Promise.all([
            files.exists("/log/a.jsonl"),
            store.append?.("/log/a.jsonl", encode("4\n")),
          ]);
          const afterRace = await text();
          // An exists started while an append opens its file (no handle open yet): what it takes
          // must not answer the read after the append (review of #486). Several times: the
          // order of the two round trips is the browser's.
          let late = "1\n2\n3\n4\n";
          let afterLate = "";
          for (
            let n = 5;
            n < 15 && afterLate === late.slice(0, afterLate.length) && !afterLate.endsWith("!");
            n++
          ) {
            await store.close();
            const line = `${n}\n`;
            const appended = store.append?.("/log/a.jsonl", encode(line));
            for (let i = 0; i < 4; i++) await Promise.resolve();
            const checked = files.exists("/log/a.jsonl");
            await appended;
            await checked;
            late += line;
            afterLate = await text();
            if (afterLate !== late) afterLate += "!";
          }
          const expected = ["1\n2\n", "1\n2\n3\n", "1\n2\n3\n4\n", late];
          const got = [afterExists, afterStats, afterRace, afterLate];
          if (JSON.stringify(got) !== JSON.stringify(expected)) {
            throw new Error(`expected ${JSON.stringify(expected)}, got ${JSON.stringify(got)}`);
          }
        } finally {
          await store.close();
        }
      },
    },
  ];
}
