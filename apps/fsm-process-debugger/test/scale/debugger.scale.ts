// The debugger at full scale (statewalker-root#774), run only explicitly: `pnpm test:scale` (never
// in a pull request's CI). `APP_SCALE`'s tree and long history per runtime, built by the scale
// harness (cached across runs); prints a Markdown row per measure, judged by `APP_SCALE_BUDGETS`.
// A measure over its budget is reported, not failed: each is a statewalker-fsm ticket.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { APP_SCALE, type ScaleShape, subProcessesOf } from "@statewalker/fsm-process.core";
import {
  RUNTIMES,
  type RuntimeName,
  scaleRuntimeOf,
} from "@statewalker/fsm-process-explorer/test/runtimes.ts";
import {
  type AppMeasure,
  reportRow,
} from "@statewalker/fsm-process-explorer/test/scale/measure.ts";
import { seedShape } from "@statewalker/fsm-process-explorer/test/scale/seed.ts";
import {
  removeSeededApp,
  seededApp,
  startSeededRuntime,
} from "@statewalker/fsm-process-explorer/test/scale/seeded-runtime.ts";
import { type Browser, chromium, type Page } from "playwright";
import { afterAll, beforeAll, describe, it } from "vitest";
// @ts-expect-error: a plain ES module without declarations
import { build } from "../../build.mjs";
import {
  expandDebuggerTree,
  openDebuggerHistory,
  openDebuggerTree,
  pageDebuggerHistory,
} from "./debugger-scenario.ts";

/** How long one wait in the page may take at full size before the measure is a failure. */
const WAIT_MS = 10 * 60_000;

let browser: Browser;
let built: string;

beforeAll(async () => {
  built = await mkdtemp(join(tmpdir(), "fsm-debugger-scale-"));
  await build({ outdir: built });
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  await rm(built, { recursive: true, force: true });
});

/** Seeds `shape`, opens the debugger over it on `name`, and runs `steps` on its page. */
async function measured(
  name: RuntimeName,
  shape: Partial<ScaleShape>,
  steps: (page: Page, url: string) => Promise<AppMeasure[]>,
) {
  const seed = await seedShape(shape);
  console.log(`seed of ${JSON.stringify(shape)}: ${Math.round(seed.ms)} ms`);
  const app = await seededApp(built, seed);
  const context = await browser.newContext();
  const loadBegin = performance.now();
  const runtime = await startSeededRuntime(name, app, seed, context, { settle: true });
  console.log(`loaded into ${name}: ${Math.round(performance.now() - loadBegin)} ms`);
  try {
    console.log((await steps(await context.newPage(), runtime.url)).map(reportRow).join("\n"));
  } finally {
    await context.close();
    await runtime.close();
    await removeSeededApp(app);
  }
}

describe.each(RUNTIMES)("the debugger at full scale, its engine on %s", (name) => {
  const sizes = APP_SCALE[scaleRuntimeOf(name)];

  it("shows a run's tree and flame chart, and expands its children", async () => {
    const tree = sizes.tree as { width: number; depth: number };
    const size = `${subProcessesOf(tree)} sub-processes`;
    await measured(name, tree, async (page, url) => {
      const options = { url, runtime: name, size, timeout: WAIT_MS };
      return [
        ...(await openDebuggerTree(page, options)),
        ...(await expandDebuggerTree(page, { ...options, width: tree.width })),
      ];
    });
  });

  it("shows a long history, steps back in it and returns to Live", async () => {
    const size = `${sizes.history.entries} entries`;
    await measured(name, sizes.history, async (page, url) => {
      const options = { url, runtime: name, size, timeout: WAIT_MS };
      return [
        ...(await openDebuggerHistory(page, options)),
        ...(await pageDebuggerHistory(page, options)),
      ];
    });
  });
});
