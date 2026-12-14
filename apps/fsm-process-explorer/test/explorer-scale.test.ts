// The explorer at scale, CI size (statewalker-root#774): `CI_APP_SCALE`'s runs, built by the scale
// harness, on each runtime; checks every run is listed and that each measure is taken. The full
// sizes run only explicitly: `pnpm test:scale` (test/scale/explorer.scale.ts).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CI_APP_SCALE } from "@statewalker/fsm-process.core";
import { type Browser, type BrowserContext, chromium } from "playwright";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error: a plain ES module without declarations
import { build } from "../build.mjs";
import { RUNTIMES, type Runtime } from "./runtimes.ts";
import { explorerAtScale } from "./scale/explorer-scenario.ts";
import { type Seed, seedShape } from "./scale/seed.ts";
import { removeSeededApp, seededApp, startSeededRuntime } from "./scale/seeded-runtime.ts";

let browser: Browser;
let built: string;
let seeded: Promise<{ seed: Seed; app: string }> | undefined;

/** The seed and its seeded app: made by the first suite that needs it (in its own hook). */
function seedOnce() {
  seeded ??= seedShape(CI_APP_SCALE.runs).then(async (seed) => ({
    seed,
    app: await seededApp(built, seed),
  }));
  return seeded;
}

beforeAll(async () => {
  built = await mkdtemp(join(tmpdir(), "fsm-explorer-scale-"));
  await build({ outdir: built });
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  if (seeded) await removeSeededApp((await seeded).app);
  await rm(built, { recursive: true, force: true });
});

let context: BrowserContext | undefined;
let runtime: Runtime | undefined;
afterEach(async () => {
  await context?.close();
  await runtime?.close();
});

describe.each(RUNTIMES)("the explorer at CI scale, its engine on %s", (name) => {
  let seed: Seed;
  let app: string;
  beforeAll(async () => {
    ({ seed, app } = await seedOnce());
  });

  it("lists every run the harness built, and measures it", async () => {
    context = await browser.newContext();
    runtime = await startSeededRuntime(name, app, seed, context);
    const page = await context.newPage();
    const runs = CI_APP_SCALE.runs.runs as number;
    const measures = await explorerAtScale(page, {
      url: runtime.url,
      runtime: name,
      runs,
      timeout: 15_000,
    });
    expect(measures.map((m) => m.what)).toEqual([
      "first run row",
      "every run listed",
      "scroll to the last run",
      "page heap, runs listed",
    ]);
    for (const m of measures) expect(m.value).toBeGreaterThan(0);
  });
});
