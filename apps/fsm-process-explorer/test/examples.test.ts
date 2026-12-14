// The example processes of fsm-process.core (statewalker-root#769) in the explorer, on each runtime
// of test/runtimes.ts (statewalker-root#768): built with that library, each example is started
// from the library and answered request by request in the run's Requests panel, as a person
// would, from its scripted answers, until the run ends. Its agent states play their scripted
// stand-ins in the engine, wherever it runs.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ProcessBundle } from "@statewalker/fsm-process.core";
import { type Browser, expect as baseExpect, chromium, type Page } from "playwright/test";
import { afterAll, beforeAll, describe, it } from "vitest";
// @ts-expect-error: a plain ES module without declarations
import { build } from "../build.mjs";
import {
  answerAll,
  EXAMPLES,
  EXAMPLES_LIBRARY,
  type ExampleSpec,
  exampleBundles,
  parameterTitle,
} from "./example-forms.ts";
import { RUNTIMES, type Runtime, startRuntime } from "./runtimes.ts";

const expect = baseExpect.configure({ timeout: 20_000 });

let browser: Browser;
let outdir: string;
let bundles: ProcessBundle[];
let page: Page;
const errors: string[] = [];

beforeAll(async () => {
  bundles = await exampleBundles();
  outdir = await mkdtemp(join(tmpdir(), "fsm-explorer-examples-"));
  await build({ outdir, library: EXAMPLES_LIBRARY });
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  await rm(outdir, { recursive: true, force: true });
});

/** Starts `spec` from the library, with its parameters filled in the Start form. */
async function start(page: Page, spec: ExampleSpec) {
  const side = page.getByRole("complementary", { name: "Library" });
  await side.getByRole("button", { name: `Start ${spec.name}`, exact: true }).click();
  for (const [name, value] of Object.entries(spec.parameters ?? {})) {
    await side.getByLabel(new RegExp(parameterTitle(bundles, spec.name, name))).fill(String(value));
  }
  await side.getByRole("button", { name: "Start", exact: true }).click();
}

describe.each(RUNTIMES)("the examples in the explorer, its engine on %s", (name) => {
  let runtime: Runtime;
  // One engine and one page for every example of a runtime: the engine starts cold once, here,
  // and each test starts its run from the library of the same page.
  beforeAll(async () => {
    runtime = await startRuntime(name, outdir);
    page = await (await browser.newContext()).newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(runtime.url);
    await expect(page.getByRole("complementary", { name: "Library" })).toBeVisible();
  });
  afterAll(async () => {
    await page?.context().close();
    await runtime?.close();
  });

  for (const spec of EXAMPLES) {
    it(`${spec.name} (${spec.kind}) runs to its end, answered in the Requests panel`, async () => {
      await start(page, spec);
      const run = page.getByRole("main", { name: "Run" });
      await expect(run.getByTestId("run-status")).toHaveText("running");
      await answerAll(page, run.getByRole("region", { name: "Requests" }), spec.name, bundles);
      await expect(run.getByTestId("run-status")).toHaveText(spec.ends.status);
      baseExpect(errors).toEqual([]);
    });
  }
});
