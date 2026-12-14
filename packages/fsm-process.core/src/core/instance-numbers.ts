// Instance numbers (statewalker-fsm#243, option b; a prototype): inside a run's files, an instance
// is named by a short number, given in the order the run first stores it (`0` the root, then 1,
// 2, …), instead of its path (`root.1.1.…`, two characters a level, so a chain of depth n stored
// O(n²) bytes of ids). The run's mapping, read and written only here, is one append-only text
// file in the run folder (core/layout.ts's INSTANCE_NUMBERS), one line per numbered instance:
//
//   <number> <parent's number> <child number>\n
//
// so a line is a few bytes whatever the depth, and a full path is rebuilt from its parent's. The
// root (`0`) has no line. A torn last line (no newline) is ignored, and the next append starts
// on a new line. In a stored file, a number stands where the path stood: a JSON number, never a
// string, so a reader tells them apart and reads runs stored before as they are.
//
// One mapping per run and store, shared by every writer of the run on that store (the log, the
// snapshots, the job records): a number is assigned once, its line appended before any file that
// uses it is written. Instance folders keep their paths (layout.ts): a folder is found without
// the mapping.
import {
  childInstancePath,
  INSTANCE_NUMBERS,
  isInstancePath,
  ROOT_INSTANCE,
  runFilePath,
} from "./layout.ts";
import type { RunFiles, RunStore } from "./ports.ts";

/** A run's instance numbers on one store. */
export type InstanceNumbers = {
  /** The instance's number: assigned, and its line stored, when it has none yet. */
  numberOf(instance: string): Promise<number>;
  /** The path of an instance number; throws when the run has no such number. */
  instanceOf(n: number): Promise<string>;
  /** A stored reference as an instance path: a number decoded, anything else as it is. */
  decode<T>(ref: T | number): Promise<T | string>;
  /** Whether a line was appended since the last call (the next run commit takes the file). */
  takeChanged(): boolean;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

type State = {
  paths: string[];
  numbers: Map<string, number>;
  loaded?: Promise<void>;
  /** The stored file ends inside a line (torn): the next append starts a new one. */
  torn: boolean;
  /** The file's text, when the store cannot append (it is rewritten whole). */
  text: string;
  queue: Promise<unknown>;
  changed: boolean;
};

const appenders = new WeakMap<RunFiles, NonNullable<RunStore["append"]>>();
const registry = new WeakMap<RunFiles, Map<string, InstanceNumbers>>();
const bases = new WeakMap<RunFiles, RunFiles>();

/**
 * Declares `wrapper` a view of `files` (the same store): their runs share one numbering. Every
 * writer of a run must reach the same numbering, or two would number instances on their own.
 */
export function sameRunFiles(wrapper: RunFiles, files: RunFiles) {
  if (wrapper !== files) bases.set(wrapper, files);
}

/** The files a numbering is kept by: the innermost known view of the store. */
function baseOf(files: RunFiles): RunFiles {
  let base = files;
  for (let next = bases.get(base); next; next = bases.get(base)) base = next;
  return base;
}

/** Lets the numbers of `store`'s runs append their lines (without, the file is rewritten). */
export function useRunStore(store: RunStore) {
  if (store.append) appenders.set(baseOf(store.files), store.append.bind(store));
}

/** Forgets what is kept of a run's numbers (its folder was removed or replaced). */
export function forgetInstanceNumbers(files: RunFiles, run: string) {
  registry.get(baseOf(files))?.delete(run);
}

/** The mapping file's text, parsed: each line's number, parent and child number. */
export function parseInstanceNumbers(text: string): {
  lines: Array<[number, number, number]>;
  torn: boolean;
} {
  const end = text.lastIndexOf("\n") + 1;
  const lines: Array<[number, number, number]> = [];
  for (const line of text.slice(0, end).split("\n")) {
    if (!line) continue;
    const [n, parent, child] = line.split(" ").map(Number);
    if (Number.isInteger(n) && Number.isInteger(parent) && Number.isInteger(child)) {
      lines.push([n, parent, child]);
    }
  }
  return { lines, torn: end < text.length };
}

async function readText(files: RunFiles, path: string): Promise<string> {
  if (!(await files.exists(path))) return "";
  let text = "";
  for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

/** The numbers of `run` on the store of `files`: one object per run and store. */
export function instanceNumbers(given: RunFiles, run: string): InstanceNumbers {
  const files = baseOf(given);
  let runs = registry.get(files);
  if (!runs) {
    runs = new Map();
    registry.set(files, runs);
  }
  const kept = runs.get(run);
  if (kept) return kept;
  const path = runFilePath(run, INSTANCE_NUMBERS);
  const state: State = {
    paths: [ROOT_INSTANCE],
    numbers: new Map([[ROOT_INSTANCE, 0]]),
    torn: false,
    text: "",
    queue: Promise.resolve(),
    changed: false,
  };
  const load = async () => {
    const text = await readText(files, path);
    const { lines, torn } = parseInstanceNumbers(text);
    for (const [n, parent, child] of lines) {
      if (state.paths[n] !== undefined) continue;
      const of = state.paths[parent];
      if (of === undefined) continue;
      const instance = childInstancePath(of, child);
      state.paths[n] = instance;
      state.numbers.set(instance, n);
    }
    state.torn = torn;
    state.text = text;
  };
  const loaded = () => {
    state.loaded ??= load();
    return state.loaded;
  };
  const store = (line: string) => {
    const next = state.queue.then(async () => {
      const text = (state.torn ? "\n" : "") + line;
      state.torn = false;
      const append = appenders.get(files);
      if (append) await append(path, encoder.encode(text));
      else {
        state.text += text;
        await files.write(path, [encoder.encode(state.text)]);
      }
      state.changed = true;
    });
    state.queue = next.catch(() => {});
    return next;
  };
  const assign = (instance: string): { n: number; stored: Promise<unknown> } => {
    const known = state.numbers.get(instance);
    if (known !== undefined) return { n: known, stored: state.queue };
    const cut = instance.lastIndexOf(".");
    const parent = assign(instance.slice(0, cut));
    const n = state.paths.length;
    state.paths[n] = instance;
    state.numbers.set(instance, n);
    const stored = store(`${n} ${parent.n} ${instance.slice(cut + 1)}\n`);
    return { n, stored };
  };
  const numbers: InstanceNumbers = {
    async numberOf(instance) {
      if (!isInstancePath(instance)) throw new RangeError(`${instance} is not an instance path`);
      await loaded();
      const { n, stored } = assign(instance);
      // Its line is stored before any file that names it by its number.
      await stored;
      return n;
    },
    async instanceOf(n) {
      await loaded();
      let instance = state.paths[n];
      if (instance === undefined) {
        // Another writer of the run may have numbered it since: read the file again.
        state.loaded = load();
        await state.loaded;
        instance = state.paths[n];
      }
      if (instance === undefined) throw new RangeError(`run ${run} has no instance number ${n}`);
      return instance;
    },
    async decode(ref) {
      return typeof ref === "number" ? numbers.instanceOf(ref) : ref;
    },
    takeChanged() {
      const changed = state.changed;
      state.changed = false;
      return changed;
    },
  };
  runs.set(run, numbers);
  return numbers;
}

/**
 * Copies a run's mapping to another run folder (an alternative of it): its numbers stay the same
 * there. Resolves the path written, relative to the run folder, or undefined when it has none.
 */
export async function copyInstanceNumbers(
  files: RunFiles,
  from: string,
  to: string,
): Promise<string | undefined> {
  const source = runFilePath(from, INSTANCE_NUMBERS);
  if (!(await files.exists(source))) return undefined;
  const parts: Uint8Array[] = [];
  for await (const bytes of files.read(source)) parts.push(bytes);
  await files.write(runFilePath(to, INSTANCE_NUMBERS), parts);
  forgetInstanceNumbers(files, to);
  return INSTANCE_NUMBERS;
}
