// The process library on disk, and the build's bundler on Node.
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import * as esbuild from "esbuild";
import { type Bundler, esbuildBundler, type LibraryFiles } from "../definitions/index.ts";

/** The build's bundler on Node: native esbuild. */
export function nodeBundler(): Bundler {
  return esbuildBundler(esbuild);
}

/**
 * Folders that are never part of a process: `node_modules`, and every folder whose name starts
 * with `.` (`.git`, a run home kept in the library: statewalker-fsm#302).
 */
const isSkipped = (name: string) => name === "node_modules" || name.startsWith(".");

/** Reads a process library folder (`processes/`) into the files the build takes. */
export async function readLibrary(dir: string): Promise<LibraryFiles> {
  const files: LibraryFiles = {};
  const walk = async (current: string) => {
    for (const entry of (await readdir(current, { withFileTypes: true })).sort((a, b) =>
      a.name < b.name ? -1 : 1,
    )) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) {
        if (!isSkipped(entry.name)) await walk(full);
      } else if (entry.isFile()) {
        files[relative(dir, full).split("\\").join("/")] = await readFile(full, "utf8");
      }
    }
  };
  await walk(dir);
  return files;
}
