// A seed for the apps' scale tests (statewalker-root#774): the runs of a harness shape
// (`prepareShape`, statewalker-fsm#215), built once on a Node run store in a cache folder and
// reused, with the bundles that ran them. Each runtime then loads the seed's files into its own
// store (seeded-runtime.ts). The cache folder's layout is written and read only here.
import { createHash } from "node:crypto";
import { access, mkdir, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  APP_SEED_CHUNK,
  BASE_SHAPE,
  buildLibrary,
  type ProcessBundle,
  type ScaleShape,
} from "@statewalker/fsm.process";
import { prepareShape, shapeLibrary } from "@statewalker/fsm.process/conformance";
import { nodeBundler, nodeRunStore } from "@statewalker/fsm.process/node";

export type Seed = {
  shape: ScaleShape;
  /** The root of the seed's run store (`nodeRunStore(dir)`). */
  dir: string;
  /** The harness's bundles the runs were started from. */
  bundles: ProcessBundle[];
  /** How long it took to get the seed (built, or found in the cache). */
  ms: number;
};

/** The marker of a finished seed: a folder without it was cut short and is built again. */
const DONE = ".seeded";
/** The seed's run store, beside the marker. */
const STORE = "store";

/** Where seeds are kept: `FSM_SCALE_CACHE`, or a folder in the system's temporary folder. */
export const defaultSeedCache = () =>
  process.env.FSM_SCALE_CACHE ?? join(tmpdir(), "fsm-app-scale");

const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );

/**
 * The seed of `given` (over `BASE_SHAPE`): built on first use, its runs settled (they end, unless
 * the shape leaves leaves waiting), then found in `cache` by the shape and the bundles' hashes.
 */
export async function seedShape(
  given: Partial<ScaleShape>,
  options: {
    cache?: string;
    /** Runs started at once (`APP_SEED_CHUNK`). */
    chunk?: number;
    /** Called with the runs stored so far, after each chunk. */
    progress?(runs: number): void;
    /** PROTOTYPE #415: entries between two run commits (a long run of many commits). */
    commitEntries?: number;
  } = {},
): Promise<Seed> {
  const begin = performance.now();
  const shape: ScaleShape = { ...BASE_SHAPE, ...given };
  const bundler = nodeBundler();
  const built = await buildLibrary(shapeLibrary(shape.depth), { bundler });
  if (!built.valid) throw new Error(`the harness's library does not build`);
  const key = createHash("sha256")
    .update(
      JSON.stringify([
        shape,
        built.bundles.map((b) => b.manifest.hash).sort(),
        options.commitEntries ?? 0,
      ]),
    )
    .digest("hex")
    .slice(0, 16);
  const cache = options.cache ?? defaultSeedCache();
  const folder = join(cache, key);
  if (!(await exists(join(folder, DONE)))) {
    const building = `${folder}.building-${process.pid}`;
    await rm(building, { recursive: true, force: true });
    await mkdir(join(building, STORE), { recursive: true });
    const runStore = nodeRunStore(join(building, STORE));
    const chunk = options.chunk ?? APP_SEED_CHUNK;
    for (let firstRun = 0; firstRun < shape.runs; firstRun += chunk) {
      const runs = Math.min(chunk, shape.runs - firstRun);
      await prepareShape(
        { bundler, runStore: () => runStore },
        { ...shape, runs },
        { firstRun, ...(options.commitEntries ? { commitEntries: options.commitEntries } : {}) },
      );
      options.progress?.(firstRun + runs);
    }
    await writeFile(join(building, DONE), "");
    await rm(folder, { recursive: true, force: true });
    await rename(building, folder);
  }
  return { shape, dir: join(folder, STORE), bundles: built.bundles, ms: performance.now() - begin };
}
