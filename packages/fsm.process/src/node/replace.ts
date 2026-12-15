// How the Node run store replaces a small file (statewalker-fsm#206), defined once. On ext4 a
// rename over an existing file forces a writeback of the new file (`auto_da_alloc`), which cost a
// long run most of its time; a rename to a free name does not. So a replace parks the file under
// a hidden name beside it, renames the new file (a temporary) in, and removes the parked file.
//
// While a file is parked and missing, readers take the parked file for it: its old content. That
// covers another host reading the run during a replace, and a crash between the two renames. A
// crash anywhere leaves the old content or the new one, as a rename over the file did. A parked
// file beside its file is a crash's leftover: readers ignore it, and the next replace or
// `settle` removes it. After a power loss, a file just replaced can come back empty: without the
// forced writeback, its content may not have reached the disk (accepted on #206).
import {
  closeSync,
  fstatSync,
  openSync,
  renameSync,
  type Stats,
  statSync,
  unlinkSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";

const PARKED = ".webrun-old-";

/** No file there: none at the path, or a file where the path has a folder. */
const missing = (error: unknown) => {
  const code = (error as NodeJS.ErrnoException).code;
  return code === "ENOENT" || code === "ENOTDIR";
};
const present = (full: string) => statSync(full, { throwIfNoEntry: false }) !== undefined;

/** The hidden name a file named `name` is parked under. */
export const parkedName = (name: string) => `${PARKED}${name}`;

/** The name of the file a folder entry parks, or undefined when it is not a parked file. */
export const parkedFileOf = (name: string): string | undefined =>
  name.startsWith(PARKED) && name.length > PARKED.length ? name.slice(PARKED.length) : undefined;

/** The path the file at `full` is parked at. */
const parkedPath = (full: string) => join(dirname(full), parkedName(basename(full)));

/**
 * Replaces the file at `full` with the temporary `tmp` beside it, synchronously, without renaming
 * over an existing file. With no file at `full`, it is a rename to the free name.
 */
export function replaceFile(full: string, tmp: string): void {
  const parked = parkedPath(full);
  try {
    // Over a crash's leftover, if any: it held older content than the file.
    renameSync(full, parked);
  } catch (error) {
    // No file: a new one, or a crash parked it already (it is the content to keep until now).
    if (!missing(error)) throw error;
  }
  renameSync(tmp, full);
  try {
    unlinkSync(parked);
  } catch (error) {
    if (missing(error)) return;
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "EISDIR" && code !== "EPERM") throw error;
    // It parked a folder: a file cannot replace one. Put the folder back, as it was.
    renameSync(full, tmp);
    renameSync(parked, full);
    throw Object.assign(new Error(`EISDIR: a folder, not a file: ${full}`), { code: "EISDIR" });
  }
}

/** Rounds of the file and its parked one before a reader takes the file as missing. */
const ROUNDS = 16;

/**
 * Opens the file at `full` for reading, or its parked file while it is missing (`parked`);
 * undefined when neither is there. Seeing neither, the reader looks again: a replace may have
 * moved the file between its two opens.
 */
export function openFile(full: string): { fd: number; parked: boolean } | undefined {
  const parked = parkedPath(full);
  for (let round = 0; round < ROUNDS; round++) {
    for (const path of [full, parked]) {
      try {
        return { fd: openSync(path, "r"), parked: path === parked };
      } catch (error) {
        if (!missing(error)) throw error;
      }
    }
    if (round && !present(full) && !present(parked)) return undefined;
  }
  return undefined;
}

/** Whether the file at `full` exists, as itself or parked. */
export function fileExists(full: string): boolean {
  const opened = openFile(full);
  if (!opened) return false;
  closeSync(opened.fd);
  return true;
}

/** The stats of the file (or folder) at `full`, the parked file's while it is missing. */
export function statFile(full: string): Stats | undefined {
  const stat = statSync(full, { throwIfNoEntry: false });
  if (stat) return stat;
  const opened = openFile(full);
  if (!opened) return undefined;
  try {
    return fstatSync(opened.fd);
  } finally {
    closeSync(opened.fd);
  }
}

/**
 * Before the writer removes, moves or copies the path at `full` by other means: a parked file
 * whose file is missing becomes the file again, and a leftover beside its file is removed.
 */
export function settle(full: string): void {
  const parked = parkedPath(full);
  if (!present(parked)) return;
  if (present(full)) unlinkSync(parked);
  else renameSync(parked, full);
}
