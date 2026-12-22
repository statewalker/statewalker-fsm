// A run repository opened for reading, repack-safe (statewalker-fsm#414, #505): the one way a
// reader that is not the run's own repository (a bundle, a served upload-pack) opens it. Its
// object kernel looks again in its packs when a repack counted since it opened moved an object
// (open-packs.ts), and its history (commits, trees, blobs, tags, and what vcs-transport's pack
// export reads through vcs-core's serialization API) is built on that kernel, so no lookup goes
// around the guard. Of an alternative's run folder (a linked worktree): the repository it links
// to, and its link.
import {
  createHistoryFromComponents,
  type GitObjects,
  type History,
  type PackSet,
} from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import type { RunFiles } from "../../history/index.ts";
import { backendMemoryOptions, type VcsMemoryProfile } from "./memory.ts";
import { packsSeen, retryingAfterRepack } from "./open-packs.ts";
import { scopedFiles } from "./webrun-vcs.ts";
import { readWorktreeLink, type WorktreeLink } from "./worktree-link.ts";

/** A run repository opened for reading, every object lookup across repacks. */
export interface RunRepositoryReader {
  /** The link of an alternative's run folder; undefined for a run's own repository. */
  link: WorktreeLink | undefined;
  /** The folder of the repository read (the linked one for an alternative). */
  repoDir: string;
  /** The files of `repoDir`, as the repository reads them. */
  files: ReturnType<typeof scopedFiles>;
  /** Its history, built on `objects`. */
  history: History;
  /** Its object kernel, retrying a miss after a repack. */
  objects: GitObjects;
  /** Its installed packs. */
  packs: PackSet;
}

/**
 * Opens the repository of the run folder `dir` for reading (it must exist): `memory` bounds its
 * pack reads (statewalker-fsm#412).
 */
export async function openRunRepositoryReader(
  files: RunFiles,
  dir: string,
  memory?: VcsMemoryProfile,
): Promise<RunRepositoryReader> {
  const link = await readWorktreeLink(files, dir);
  const repoDir = link?.repoDir ?? dir;
  const scoped = scopedFiles(files, repoDir);
  // Before the backend scans its packs: a repack counted meanwhile is one it may not have seen.
  const seen = packsSeen();
  const backend = await createGitFilesBackend({
    files: scoped,
    create: false,
    logAllRefUpdates: false,
    ...backendMemoryOptions(memory),
  });
  const { packs } = backend;
  const objects = retryingAfterRepack(backend.objects, packs, seen);
  const history = createHistoryFromComponents({
    objects,
    refs: backend.history.refs,
    packs,
    ...(backend.history.commitGraph ? { commitGraph: backend.history.commitGraph } : {}),
  });
  return { link, repoDir, files: scoped, history, objects, packs };
}
