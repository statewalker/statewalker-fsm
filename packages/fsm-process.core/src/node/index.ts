// The Node entry (`@statewalker/fsm-process.core/node`): what a Node host adds to the portable
// engine. The only module that may import `node:*` (see modules.json).
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import * as esbuild from "esbuild";
import { type Bundler, esbuildBundler, type LibraryFiles } from "../definitions/index.ts";

export {
  abandonLease,
  LEASE_VERSION,
  type LeaseOptions,
  type LeaseRecord,
  leaseRunLock,
} from "./lease.ts";
export { nodeClock, nodeRunStore } from "./run-store.ts";

/** The build's bundler on Node: native esbuild. */
export function nodeBundler(): Bundler {
  return esbuildBundler(esbuild);
}

const SKIPPED = new Set(["node_modules", ".git"]);

/** Reads a process library folder (`processes/`) into the files the build takes. */
export async function readLibrary(dir: string): Promise<LibraryFiles> {
  const files: LibraryFiles = {};
  const walk = async (current: string) => {
    for (const entry of (await readdir(current, { withFileTypes: true })).sort((a, b) =>
      a.name < b.name ? -1 : 1,
    )) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        if (!SKIPPED.has(entry.name)) await walk(full);
      } else if (entry.isFile()) {
        files[relative(dir, full).split("\\").join("/")] = await readFile(full, "utf8");
      }
    }
  };
  await walk(dir);
  return files;
}
