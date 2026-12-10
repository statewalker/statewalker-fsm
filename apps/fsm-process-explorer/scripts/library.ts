// Builds the sample library (processes/) into bundles, in Node, and writes the app's library file.
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildLibrary } from "@statewalker/fsm-process.core";
import { nodeBundler, readLibrary } from "@statewalker/fsm-process.core/node";
import { encodeLibrary, LIBRARY_FILE } from "../src/library-file.ts";

export async function writeLibrary(processes: string, outdir: string): Promise<void> {
  const built = await buildLibrary(await readLibrary(processes), { bundler: nodeBundler() });
  if (!built.valid) throw new Error(`the library does not build: ${JSON.stringify(built.issues)}`);
  await writeFile(join(outdir, LIBRARY_FILE), encodeLibrary(built.bundles));
}
