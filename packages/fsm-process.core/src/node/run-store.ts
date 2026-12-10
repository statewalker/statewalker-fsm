// The run store of a Node host.
import { randomBytes } from "node:crypto";
import { appendFile, mkdir, open, rename, rm } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import type { RunStore } from "../core/index.ts";

/**
 * The run store of a Node host: run repositories in the folder `rootDir`, through the Node
 * FilesApi, with `append` on `fs.appendFile` (log chunks grow without being rewritten).
 */
export function nodeRunStore(rootDir: string): RunStore & { readonly rootDir: string } {
  const root = resolve(rootDir);
  const base = new NodeFilesApi({ rootDir: root });
  const onDisk = (path: string) => {
    const full = resolve(root, `.${sep}${path}`);
    if (full !== root && !full.startsWith(root + sep)) {
      throw new Error(`"${path}" is outside the run store`);
    }
    return full;
  };
  /**
   * An atomic write in fewer calls than the FilesApi's: a temporary file beside the target (named
   * as NodeFilesApi names its own, so its `list` hides it), then a rename over the target; the
   * folder is made only when missing. Run store files are plain files: no symbolic links or
   * modes to keep.
   */
  const write = async (
    path: string,
    content: Iterable<Uint8Array> | AsyncIterable<Uint8Array>,
  ): Promise<void> => {
    const full = onDisk(path);
    if (full === root) throw Object.assign(new Error(`EISDIR: ${path}`), { code: "EISDIR" });
    const tmp = join(dirname(full), `.webrun-tmp-${randomBytes(8).toString("hex")}`);
    let handle: Awaited<ReturnType<typeof open>>;
    try {
      handle = await open(tmp, "wx");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      await mkdir(dirname(full), { recursive: true });
      handle = await open(tmp, "wx");
    }
    try {
      try {
        for await (const chunk of content) await handle.write(chunk);
      } finally {
        await handle.close();
      }
      await rename(tmp, full);
    } catch (error) {
      await rm(tmp, { force: true }).catch(() => {});
      throw error;
    }
  };
  // The Node FilesApi with that write; everything else is its own.
  const files = new Proxy(base, {
    get(target, property) {
      if (property === "write") return write;
      const value = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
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
