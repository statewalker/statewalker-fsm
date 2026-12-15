// The server's host on Node: libraries are folders on disk.
import { stat } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readLibrary } from "@statewalker/fsm-process.core/node";
import type { ServerHost } from "../server.ts";

const isFile = (path: string) =>
  stat(path).then(
    (s) => s.isFile(),
    () => false,
  );

/**
 * The library folder a file is in: the parent of the nearest folder above it that holds a
 * `process.json` or a `process.fsm.json` (a process folder). Undefined when there is none.
 */
export async function libraryRootOf(path: string): Promise<string | undefined> {
  let dir = dirname(path);
  for (;;) {
    if ((await isFile(join(dir, "process.json"))) || (await isFile(join(dir, "process.fsm.json"))))
      return dirname(dir);
    const up = dirname(dir);
    if (up === dir) return undefined;
    dir = up;
  }
}

/** The server's host over the disk: `file:` documents, libraries read with `readLibrary`. */
export function nodeHost(): ServerHost {
  return {
    async locate(uri) {
      if (!uri.startsWith("file:")) return undefined;
      const path = fileURLToPath(uri);
      const root = await libraryRootOf(path);
      return root === undefined
        ? undefined
        : { root, file: relative(root, path).split(sep).join("/") };
    },
    uriOf: (root, file) => pathToFileURL(join(root, ...file.split("/"))).href,
    read: (root) => readLibrary(root),
  };
}
