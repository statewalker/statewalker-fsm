// The CI-scale suites' seeds and seeded apps (explorer-scale.test.ts, the debugger's
// debugger-scale.test.ts), made once for the test run by its global setup (built-app.ts), with
// the seeding host's CellB project over each seeded app (cellb-prebuild.ts). Made in a suite's
// setup, the seed (~0.5 s) and the `cellb build` of its app (~0.5 s) took that setup, which has no
// retry, over the 3 s limit on a slower GitHub runner (statewalker/cellb.dev#491). Where the run's
// global setup made none (watch mode, a config without it), a suite makes its own (ci-seed.ts).
//
// The global setup loads this module through the test project's module runner
// (`project.import`), which reads the workspace's packages from their sources as the
// tests do: the setup's own modules do not (the engine's package is not built in CI).

import { CI_APP_SCALE } from "@statewalker/fsm.process";
import { type Seed, seedShape } from "./seed.ts";
import { removeSeededApp, seededApp } from "./seeded-runtime.ts";

/** A CI-scale shape's name: `CI_APP_SCALE`'s keys. */
export type CiShape = keyof typeof CI_APP_SCALE;

/** A seed and the copy of the built app serving it. */
export type SeededApp = { seed: Seed; app: string };

declare module "vitest" {
  export interface ProvidedContext {
    /** The CI-scale seeds and their seeded apps, by shape, made by the run's global setup. */
    ciSeeds?: Partial<Record<CiShape, SeededApp>>;
  }
}

/** The seed of `CI_APP_SCALE[shape]` and its seeded app over the built app `app`. */
export async function makeCiSeed(app: string, shape: CiShape): Promise<SeededApp> {
  const seed = await seedShape(CI_APP_SCALE[shape]);
  return { seed, app: await seededApp(app, seed) };
}

/** Makes the seed of each of `shapes` and its seeded app over the built app `app`. */
export async function makeCiSeeds(
  app: string,
  shapes: CiShape[],
): Promise<Partial<Record<CiShape, SeededApp>>> {
  const made: Partial<Record<CiShape, SeededApp>> = {};
  try {
    // One after another: each seed builds its library and its runs with all of the CPU.
    for (const shape of shapes) made[shape] = await makeCiSeed(app, shape);
  } catch (error) {
    await removeCiSeeds(made);
    throw error;
  }
  return made;
}

/** Removes the seeded apps of `seeds` (the seeds stay in their cache). */
export async function removeCiSeeds(seeds: Partial<Record<CiShape, SeededApp>>): Promise<void> {
  await Promise.all(Object.values(seeds).map((s) => s && removeSeededApp(s.app)));
}
