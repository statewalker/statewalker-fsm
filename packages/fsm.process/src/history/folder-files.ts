// The files below a folder of a run (statewalker-root#649, a folder downloaded as one archive):
// as a commit holds them, or as the run folder holds them. Paths are relative to the run folder,
// sorted, so an archive lists them in one order wherever it is made.
import { type RunFiles, runFilePath, runRelativePath } from "../core/index.ts";
import type { RunRepositoryReader } from "./repository.ts";

/** The files below `folder` at `commit`; empty when the commit holds no such folder. */
export async function committedFiles(
  repo: RunRepositoryReader,
  commit: string,
  folder: string,
): Promise<string[]> {
  const out: string[] = [];
  const walk = async (dir: string) => {
    for (const name of await repo.list(commit, dir)) {
      const path = `${dir}/${name}`;
      if (await repo.treeId(commit, path)) await walk(path);
      else out.push(path);
    }
  };
  if (await repo.treeId(commit, folder)) await walk(folder);
  return out.sort();
}

/** The files below `folder` in the run folder of `run`; empty when there is no such folder. */
export async function folderFiles(files: RunFiles, run: string, folder: string): Promise<string[]> {
  const full = runFilePath(run, folder);
  if (!(await files.exists(full))) return [];
  const out: string[] = [];
  for await (const entry of files.list(full, { recursive: true })) {
    if (entry.kind !== "file") continue;
    const path = runRelativePath(run, entry.path);
    if (path !== undefined) out.push(path);
  }
  return out.sort();
}

/** The paths of `paths` below `folder` (relative to the run folder). */
export const below = (paths: Iterable<string>, folder: string): string[] =>
  [...paths].filter((path) => path.startsWith(`${folder}/`));

/** A file of the run folder, its size first (one pass when the store cannot tell), streamed. */
export async function openFolderFile(
  files: RunFiles,
  run: string,
  path: string,
): Promise<{ size: number; content: AsyncIterable<Uint8Array> } | undefined> {
  const full = runFilePath(run, path);
  if (!(await files.exists(full))) return undefined;
  const stats = await (
    files as { stats?(path: string): Promise<{ kind: string; size?: number } | undefined> }
  ).stats?.(full);
  let size = stats?.kind === "file" ? stats.size : undefined;
  if (size === undefined) {
    size = 0;
    for await (const part of files.read(full)) size += part.length;
  }
  const total = size;
  return {
    size,
    // By ranges: a store may otherwise hand a whole file over as one chunk.
    content: (async function* () {
      for (let start = 0; start < total; start += READ_CHUNK) {
        yield* files.read(full, { start, length: Math.min(READ_CHUNK, total - start) });
      }
    })(),
  };
}

/** The bytes read from the run folder at once when a file goes into an archive. */
const READ_CHUNK = 64 * 1024;
