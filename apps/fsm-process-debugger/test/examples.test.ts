// The example processes of fsm-process.core (statewalker-root#769) in the debugger, on each runtime
// of the explorer's test/runtimes.ts (statewalker-root#768): each example's definition is opened,
// started with its parameters, and its requests answered in the debugger's Requests panel from its
// scripted answers, until the run ends. Its agent states play their scripted stand-ins.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ProcessBundle } from "@statewalker/fsm-process.core";
import {
  answerAll,
  EXAMPLES,
  EXAMPLES_LIBRARY,
  type ExampleSpec,
  exampleBundles,
  parameterTitle,
} from "@statewalker/fsm-process-explorer/test/example-forms.ts";
import {
  RUNTIMES,
  type Runtime,
  startRuntime,
} from "@statewalker/fsm-process-explorer/test/runtimes.ts";
import { type Browser, expect as baseExpect, chromium, type Page } from "playwright/test";
import { afterAll, beforeAll, describe, it } from "vitest";
// @ts-expect-error: a plain ES module without declarations
import { build } from "../build.mjs";

const expect = baseExpect.configure({ timeout: 20_000 });

let browser: Browser;
let outdir: string;
let bundles: ProcessBundle[];
let page: Page;
const errors: string[] = [];

beforeAll(async () => {
  bundles = await exampleBundles();
  outdir = await mkdtemp(join(tmpdir(), "fsm-debugger-examples-"));
  await build({ outdir, library: EXAMPLES_LIBRARY });
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  await rm(outdir, { recursive: true, force: true });
});

const toolbar = () => page.getByRole("region", { name: "Run control", exact: true });
const targetSelect = () => page.getByRole("combobox", { name: "Target", exact: true });

/** Opens `spec`'s definition and starts it with its parameters; resolves once the run is open. */
async function start(spec: ExampleSpec) {
  await targetSelect().selectOption({ label: `${spec.name} (definition)` });
  await expect(toolbar()).toContainText("no run yet");
  for (const [name, value] of Object.entries(spec.parameters ?? {})) {
    await toolbar()
      .getByLabel(new RegExp(parameterTitle(bundles, spec.name, name)))
      .fill(String(value));
  }
  await toolbar().getByRole("button", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/#run=/);
}

describe.each(RUNTIMES)("the examples in the debugger, its engine on %s", (name) => {
  let runtime: Runtime;
  // One engine and one page for every example of a runtime: the engine starts cold once.
  beforeAll(async () => {
    runtime = await startRuntime(name, outdir);
    page = await (await browser.newContext()).newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(runtime.url);
    await expect(page.getByRole("option", { name: "Expense (definition)" })).toBeAttached();
  });
  afterAll(async () => {
    await page?.context().close();
    await runtime?.close();
  });

  for (const spec of EXAMPLES) {
    it(`${spec.name} (${spec.kind}) runs to its end, answered in the Requests panel`, async () => {
      await start(spec);
      const requests = page.getByRole("region", { name: "Requests" });
      await answerAll(page, requests, spec.name, bundles);
      await expect(toolbar()).toContainText("finished: read-only");
      await expect(targetSelect().locator("option:checked")).toContainText(spec.ends.status);
      baseExpect(errors).toEqual([]);
    });
  }
});
