// A CI-scale suite's seed (ci-seeds.ts): the one the run's global setup made, or one made here.
import { inject } from "vitest";
import { type CiShape, makeCiSeed, type SeededApp } from "./ci-seeds.ts";
import { removeSeededApp } from "./seeded-runtime.ts";

/**
 * The seed of `CI_APP_SCALE[shape]` over the built app `built`: the run's (`inject("ciSeeds")`),
 * or one made here. `remove` removes it if it was made here.
 */
export async function ciSeed(
  shape: CiShape,
  built: string,
): Promise<SeededApp & { remove(): Promise<void> }> {
  const provided = inject("ciSeeds")?.[shape];
  if (provided) return { ...provided, remove: async () => {} };
  const made = await makeCiSeed(built, shape);
  return { ...made, remove: () => removeSeededApp(made.app) };
}
