// The helpers and the evaluator run where the engine cannot be imported (process bundles, a Worker
// Loader isolate) from source generated from their own functions. This checks the generated source
// works even from a minified build re-bundled with esbuild's keepNames (wrangler's default).
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import * as here from "../../src/definitions/trigger-api.ts";

type Api = typeof here;
const entry = fileURLToPath(new URL("../../src/definitions/trigger-api.ts", import.meta.url));
const toUrl = (code: string) =>
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;

async function builtApi(options: { minify: boolean; keepNames: boolean }): Promise<Api> {
  const out = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    logLevel: "silent",
    ...options,
  });
  return import(/* @vite-ignore */ toUrl(out.outputFiles[0].text));
}

async function check(api: Api) {
  // Process code: the helpers module.
  const helpers = await import(/* @vite-ignore */ toUrl(api.triggersModuleSource()));
  const review = helpers.observe({ watch: ["var:order", "clock"] }, (d: any) =>
    d.get("var:order.total") > 10 ? "big" : d.reached(2_000) ? "late" : undefined,
  );
  const inbox = helpers.watchFolder("/inbox", { added: "received" });
  // The isolate: the evaluator, defined from its source.
  const evaluate = new Function(`${api.triggerRuntimeSource()}\nreturn evaluateTrigger;`)();
  const base = { now: 1_000, state: { enteredAt: 0 }, lists: {} };
  expect(evaluate(review, { ...base, values: { "var:order": { total: 3 } } })).toEqual({
    wakes: [2_000],
  });
  expect(evaluate(review, { ...base, values: { "var:order": { total: 30 } } }).proposal).toEqual({
    event: "big",
  });
  expect(() =>
    evaluate(
      helpers.observe({ watch: ["var:a"] }, (d: any) => d.get("var:b")),
      {
        ...base,
        values: {},
      },
    ),
  ).toThrow(/var:b outside the declared watches/);
  const lists = (names: string[]) => ({ "file:/inbox/*": names.map((name) => ({ name })) });
  const armed = evaluate(inbox, { ...base, values: {}, lists: lists([]), init: true });
  expect(armed.seen).toEqual([]);
  expect(evaluate(inbox, { ...base, values: {}, lists: lists(["a"]), seen: armed.seen })).toEqual({
    proposal: { event: "received", facts: { name: "a", path: "/inbox/a" } },
    seen: ["a"],
    wakes: [],
  });
}

describe("the generated trigger sources", () => {
  it("work from the module as it is", () => check(here));
  for (const minify of [false, true]) {
    for (const keepNames of [false, true]) {
      it(`work from a build (minify ${minify}, keepNames ${keepNames})`, async () =>
        check(await builtApi({ minify, keepNames })));
    }
  }
});
