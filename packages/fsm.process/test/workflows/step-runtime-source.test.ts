// The step runtime as source (statewalker/statewalker-fsm#474): an isolate that cannot import the
// engine (a Worker Loader's worker, a worker of the isolated pool) gets it generated from the
// runtime's own functions (`stepRuntimeSource`), as it gets the trigger evaluator. A host's build
// of the engine may keep names or minify (isolate-kept-names.test.ts): the source it ships must
// run all the same, and observe the same steps as the runtime the engine runs itself.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { type BuildOptions, build } from "esbuild";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { failureOf, type StepPort, type WorkflowStep } from "../../src/workflows/index.ts";
import { memoryJournal, memoryPort } from "./memory-port.ts";
import { type Observed, type Scenario, scenarios } from "./scenarios.ts";

const BUILDS: Record<string, BuildOptions> = {
  "as the source is": {},
  "kept names (wrangler's default, CellB's)": { keepNames: true },
  "kept names and minified (wrangler deploy --minify)": { keepNames: true, minify: true },
  minified: { minify: true },
  "kept names, minified, lowered to ES2019": { keepNames: true, minify: true, target: "es2019" },
};

type Built = { stepRuntimeSource: () => string };

let dir: string;
const built: Record<string, Built> = {};

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "fsm-step-runtime-"));
  const entry = join(dir, "entry.ts");
  const src = new URL("../../src/", import.meta.url).pathname;
  await writeFile(
    entry,
    `export { stepRuntimeSource } from ${JSON.stringify(join(src, "workflows/steps.ts"))};\n`,
  );
  await Promise.all(
    Object.entries(BUILDS).map(async ([name, options], i) => {
      const outfile = join(dir, `engine-${i}.mjs`);
      await build({
        entryPoints: [entry],
        outfile,
        bundle: true,
        format: "esm",
        platform: "neutral",
        logLevel: "error",
        ...options,
      });
      built[name] = await import(pathToFileURL(outfile).href);
    }),
  );
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

/** The generated runtime's `workflowStep(port)`, as an isolate defines it. */
async function generated(engine: Built): Promise<(port: StepPort) => WorkflowStep> {
  const source = `${engine.stepRuntimeSource()}\nexport { workflowStep };\n`;
  const mod = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  return mod.workflowStep;
}

const T0 = Date.UTC(2026, 0, 1);

/** A scenario on a step API made by `make`, over a port in memory. */
async function observe(s: Scenario, make: (port: StepPort) => WorkflowStep): Promise<Observed> {
  const p = memoryPort(memoryJournal(), T0, make);
  let end: Pick<Observed, "status" | "output" | "error"> = { status: "running" };
  const event = { payload: s.params ?? {}, timestamp: new Date(T0), instanceId: "i1" };
  Promise.resolve()
    .then(() => s.code.run(event, p.step))
    .then(
      (output) => (end = { status: "complete", output: structuredClone(output) ?? null }),
      (e) => (end = { status: "errored", error: failureOf(e) }),
    );
  await p.settle();
  await s.drive(p);
  await p.settle();
  return { ...end, steps: p.store.logged };
}

describe.each(Object.keys(BUILDS))("the step runtime's source, from an engine built %s", (name) => {
  it("ships no call of a build's name helper", () => {
    expect(built[name].stepRuntimeSource()).not.toMatch(/__name\b/);
  });

  for (const s of scenarios) {
    it(`observes what the runtime does: ${s.name}`, async () => {
      const { createWorkflowStep } = await import("../../src/workflows/index.ts");
      const expected = await observe(s, createWorkflowStep);
      expect(expected.status).toMatch(/complete|errored/);
      expect(await observe(s, await generated(built[name]))).toEqual(expected);
    });
  }
});
