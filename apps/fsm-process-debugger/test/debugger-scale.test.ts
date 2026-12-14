// The debugger at scale, CI size (statewalker-root#774): `CI_APP_SCALE`'s tree and long history,
// built by the scale harness, on each runtime; checks what each panel shows and that each measure
// is taken. One runtime and page per run, shared by its suite's tests: opening, then the
// interactions. The full sizes run only explicitly: `pnpm test:scale` (test/scale/debugger.scale.ts).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CI_APP_SCALE } from "@statewalker/fsm-process.core";
import { RUNTIMES, type Runtime } from "@statewalker/fsm-process-explorer/test/runtimes.ts";
import type { AppMeasure } from "@statewalker/fsm-process-explorer/test/scale/measure.ts";
import { type Seed, seedShape } from "@statewalker/fsm-process-explorer/test/scale/seed.ts";
import {
  removeSeededApp,
  seededApp,
  startSeededRuntime,
} from "@statewalker/fsm-process-explorer/test/scale/seeded-runtime.ts";
import { type Browser, type BrowserContext, chromium, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error: a plain ES module without declarations
import { build } from "../build.mjs";
import {
  expandDebuggerTree,
  openDebuggerHistory,
  openDebuggerTree,
  pageDebuggerHistory,
} from "./scale/debugger-scenario.ts";

type Kind = "tree" | "history";

let browser: Browser;
let built: string;
const seeds = new Map<Kind, Promise<{ seed: Seed; app: string }>>();

/** The seed of a kind of run and its seeded app: made by the first suite that needs it. */
function seedOf(kind: Kind) {
  let made = seeds.get(kind);
  if (!made) {
    made = seedShape(CI_APP_SCALE[kind]).then(async (seed) => ({
      seed,
      app: await seededApp(built, seed),
    }));
    seeds.set(kind, made);
  }
  return made;
}

beforeAll(async () => {
  built = await mkdtemp(join(tmpdir(), "fsm-debugger-scale-"));
  await build({ outdir: built });
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  for (const made of seeds.values()) await removeSeededApp((await made).app);
  await rm(built, { recursive: true, force: true });
});

/** A seeded runtime and a page for one suite, opened in its beforeAll. */
function opened(name: (typeof RUNTIMES)[number], kind: Kind) {
  const state = {} as { context: BrowserContext; runtime: Runtime; page: Page };
  beforeAll(async () => {
    const { seed, app } = await seedOf(kind);
    state.context = await browser.newContext();
    state.runtime = await startSeededRuntime(name, app, seed, state.context);
    state.page = await state.context.newPage();
  });
  afterAll(async () => {
    await state.context?.close();
    await state.runtime?.close();
  });
  return state;
}

const taken = (measures: AppMeasure[], count: number) => {
  expect(measures).toHaveLength(count);
  for (const m of measures) expect(m.value).toBeGreaterThan(0);
};

describe.each(RUNTIMES)("the debugger at CI scale, its engine on %s", (name) => {
  const options = (state: { runtime: Runtime }, size: string) => ({
    url: state.runtime.url,
    runtime: name,
    size,
    timeout: 15_000,
  });

  describe("a run with a tree of sub-processes", () => {
    const state = opened(name, "tree");
    const size = "6 sub-processes";
    it("shows its run tree and flame chart", async () => {
      taken(await openDebuggerTree(state.page, options(state, size)), 3);
    });
    it("expands the root's children", async () => {
      const width = CI_APP_SCALE.tree.width as number;
      taken(await expandDebuggerTree(state.page, { ...options(state, size), width }), 1);
    });
  });

  describe("a run with a long history", () => {
    const state = opened(name, "history");
    const size = `${CI_APP_SCALE.history.entries} entries`;
    it("shows its history", async () => {
      taken(await openDebuggerHistory(state.page, options(state, size)), 2);
    });
    it("scrolls it, steps back in it and returns to Live", async () => {
      taken(await pageDebuggerHistory(state.page, options(state, size)), 3);
    });
  });
});
