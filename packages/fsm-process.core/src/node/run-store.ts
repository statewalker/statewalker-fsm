// The run store of a Node host.
import { appendFile, mkdir } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import type { RunStore } from "../core/index.ts";

/**
 * The run store of a Node host: run repositories in the folder `rootDir`, through the Node
 * FilesApi, with `append` on `fs.appendFile` (log chunks grow without being rewritten).
 */
export function nodeRunStore(rootDir: string): RunStore & { readonly rootDir: string } {
  const root = resolve(rootDir);
  const files = new NodeFilesApi({ rootDir: root });
  const onDisk = (path: string) => {
    const full = resolve(root, `.${sep}${path}`);
    if (full !== root && !full.startsWith(root + sep)) {
      throw new Error(`"${path}" is outside the run store`);
    }
    return full;
  };
  return {
    rootDir: root,
    files,
    async append(path, bytes) {
      const full = onDisk(path);
      try {
        await appendFile(full, bytes);
      } catch (error) {
        // A chunk's first entry: its folder may not exist yet (one mkdir per chunk, not per entry).
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        await mkdir(dirname(full), { recursive: true });
        await appendFile(full, bytes);
      }
    },
  };
}
