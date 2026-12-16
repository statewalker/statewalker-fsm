// The example processes of fsm.process (statewalker-root#769) in the explorer, on each runtime
// of test/runtimes.ts (statewalker-root#768): built with that library, each example is started
// from the library and answered request by request in the run's Requests panel, as a person
// would, from its scripted answers, until the run ends. Its agent states play their scripted
// stand-ins in the engine, wherever it runs.
import type { ProcessBundle } from "@statewalker/fsm.process";
import { type Browser, expect as baseExpect, chromium, type Page } from "playwright/test";
import { afterAll, beforeAll, describe, inject, it } from "vitest";
import {
  answerAll,
  EXAMPLES,
  type ExampleSpec,
  exampleBundles,
  parameterTitle,
  runsOn,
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
  outdir = inject("builtApp");
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

/** Starts `spec` from the library, with its parameters filled in the Start form. */
async function start(page: Page, spec: ExampleSpec) {
  const side = page.getByRole("complementary", { name: "Library" });
  await side.getByRole("button", { name: `Start ${spec.name}`, exact: true }).click();
  // The chosen process's form, before its Start: until the engine answers the choice, the form of
  // the example before is still shown, Start button and all. An example with no parameters to
  // fill clicked that one on a loaded runner: the earlier process started again, or the click was
  // lost while the form was replaced (#371).
  await expect(
    side.getByRole("heading", { name: `Start ${spec.name}`, exact: true }),
  ).toBeVisible();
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
    // The runtime makes the test's browser context: cellb-browser runs the engine in a tab of it.
    const started = await startRuntime(name, outdir, { browser });
    runtime = started;
    page = await started.context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(runtime.url);
    await expect(page.getByRole("complementary", { name: "Library" })).toBeVisible();
  });
  afterAll(async () => {
    await page?.context().close();
    await runtime?.close();
  });

  for (const spec of EXAMPLES) {
    (runsOn(spec, name) ? it : it.skip)(
      `${spec.name} (${spec.kind}) runs to its end, answered in the Requests panel`,
      async () => {
        await start(page, spec);
        const run = page.getByRole("main", { name: "Run" });
        await expect(run.getByTestId("run-status")).toHaveText("running");
        await answerAll(page, run.getByRole("region", { name: "Requests" }), spec.name, bundles);
        await expect(run.getByTestId("run-status")).toHaveText(spec.ends.status);
        baseExpect(errors).toEqual([]);
      },
    );
  }
});
