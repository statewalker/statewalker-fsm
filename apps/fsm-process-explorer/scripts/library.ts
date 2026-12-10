// Builds the sample library (processes/) into bundles, in Node: the app ships them as
// library.json and the engine's Worker publishes them at start.
import { buildLibrary, type ProcessBundle } from "@statewalker/fsm-process.core";
import { nodeBundler, readLibrary } from "@statewalker/fsm-process.core/node";

export async function libraryBundles(dir: string): Promise<ProcessBundle[]> {
  const built = await buildLibrary(await readLibrary(dir), { bundler: nodeBundler() });
  if (!built.valid) throw new Error(`the library does not build: ${JSON.stringify(built.issues)}`);
  return built.bundles;
}
