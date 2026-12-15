// A run does not rest while a handler or a trigger evaluation is still running (found with code in worker threads,
// statewalker-fsm#115): with a loader whose handlers take time, as code in another isolate does,
// `settled` must wait for them, even when the visit waits for a person already.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, it } from "vitest";
import { scenarios } from "../../src/conformance/index.ts";
import {
  CI_SCALE,
  filesRunStore,
  importLoader,
  type ProcessLoader,
  type StateHandler,
} from "../../src/core/index.ts";
import type { ProcessBundle } from "../../src/definitions/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

// A few ms are enough for a handler to end in a later task than the one that started it, as code in
// another isolate does; the scale scenario runs hundreds of them one after another.
const late = async <T>(call: () => T | Promise<T>): Promise<T> => {
  await new Promise((r) => setTimeout(r, 5));
  return call();
};

/** `importLoader`, its handlers and trigger evaluations each starting 5 ms late. */
function slowLoader(bundles: Map<string, ProcessBundle>): ProcessLoader {
  const loader = importLoader(async (hash) => bundles.get(hash));
  return {
    async load(hash) {
      const loaded = await loader.load(hash);
      const handlers = Object.fromEntries(
        Object.entries(loaded.module.handlers).map(([layer, byState]) => [
          layer,
          Object.fromEntries(
            Object.entries(byState).map(([state, handler]): [string, StateHandler] => [
              state,
              (ctx) => late(() => handler(ctx)),
            ]),
          ),
        ]),
      );
      const triggers = Object.fromEntries(
        Object.entries(loaded.module.triggers).map(([name, trigger]) => [
          name,
          { ...trigger, evaluate: (input: never) => late(() => trigger.evaluate(input)) },
        ]),
      );
      return { ...loaded, module: { ...loaded.module, handlers, triggers } };
    },
  };
}

const names = [
  "jobs: a handler reads its job's view, and its recorded outcome once run again",
  "scale: many children and a long history; waiting children evicted and reloaded on demand",
];

describe("slow handlers", () => {
  for (const name of names) {
    it(name, async () => {
      const scenario = scenarios.find((s) => s.name === name);
      if (!scenario) throw new Error(`no scenario ${name}`);
      await scenario.run({
        bundler: nodeBundler(),
        runStore: () => filesRunStore(new MemFilesApi()),
        loader: slowLoader,
        scale: CI_SCALE,
      });
    }, 60_000);
  }
});
