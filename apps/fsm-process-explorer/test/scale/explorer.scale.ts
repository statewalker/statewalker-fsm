// The explorer at full scale (statewalker-root#774), run only explicitly: `pnpm test:scale`
// (never in a pull request's CI). `APP_SCALE`'s runs per runtime, built by the scale harness
// (cached across runs: seed.ts); prints a Markdown row per measure, judged by `APP_SCALE_BUDGETS`.
// A measure over its budget is reported, not failed: each is a statewalker-fsm ticket.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { APP_SCALE } from "@statewalker/fsm-process.core";
import { type Browser, chromium } from "playwright";
import { afterAll, beforeAll, describe, it } from "vitest";
// @ts-expect-error: a plain ES module without declarations
import { build } from "../../build.mjs";
import { RUNTIMES, scaleRuntimeOf } from "../runtimes.ts";
import { explorerAtScale } from "./explorer-scenario.ts";
import { reportRow } from "./measure.ts";
import { seedShape } from "./seed.ts";
import { removeSeededApp, seededApp, startSeededRuntime } from "./seeded-runtime.ts";

/** How long one wait in the page may take at full size before the measure is a failure. */
const WAIT_MS = 10 * 60_000;

let browser: Browser;
let built: string;

beforeAll(async () => {
  built = await mkdtemp(join(tmpdir(), "fsm-explorer-scale-"));
  await build({ outdir: built });
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  await rm(built, { recursive: true, force: true });
});

describe.each(RUNTIMES)("the explorer at full scale, its engine on %s", (name) => {
  it("lists every run and is measured", async () => {
    const sizes = APP_SCALE[scaleRuntimeOf(name)];
    const seed = await seedShape(sizes.runs, {
      progress: (runs) => console.log(`seeded ${runs} runs`),
    });
    console.log(`seed of ${sizes.runs.runs} runs: ${Math.round(seed.ms)} ms`);
    const app = await seededApp(built, seed);
    const context = await browser.newContext();
    const loadBegin = performance.now();
    const runtime = await startSeededRuntime(name, app, seed, context, { settle: true });
    console.log(`loaded into ${name}: ${Math.round(performance.now() - loadBegin)} ms`);
    try {
      const measures = await explorerAtScale(await context.newPage(), {
        url: runtime.url,
        runtime: name,
        runs: sizes.runs.runs as number,
        timeout: WAIT_MS,
      });
      console.log(measures.map(reportRow).join("\n"));
    } finally {
      await context.close();
      await runtime.close();
      await removeSeededApp(app);
    }
  });
});
