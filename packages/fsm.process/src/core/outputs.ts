// The outputs baseline of a leaf visit: its declared outputs as they were when it first started,
// kept in the instance's snapshot (`outputs`) and logged as an `outputs` history entry. This
// module owns its shape: the keys (`file:<path>`, `variable:<name>`), the digest of each value
// (SHA-256 hex of the file's text or the variable's JSON; `null` when absent) and how two
// baselines compare. Everything else reads and writes baselines through it.
//
// A pattern entry (`issues/*.md`, statewalker-fsm#428) is one key, `file:<pattern>`: the digest of
// the lines `<path>\n<digest of its text>\n` of every matching file, sorted by path; `null` when
// none matches. Adding, removing or changing a matching file changes it.
import { type DataSpecs, isPathPattern } from "../definitions/index.ts";
import { Sha256 } from "./sha256.ts";

/** The digest of each declared output, by key. */
export type OutputDigests = Record<string, string | null>;

/** A leaf visit's outputs baseline. */
export type OutputsBaseline = { state: string; visit: number; entry: OutputDigests };

const encoder = new TextEncoder();

const digest = (value: string | undefined) =>
  value === undefined ? null : new Sha256().update(encoder.encode(value)).hex();

/** The digests of the required declared outputs, as they are now. */
export async function readOutputDigests(
  outputs: DataSpecs | undefined,
  read: (path: string) => Promise<string | undefined>,
  variables: Record<string, unknown>,
  /** The paths a pattern matches now, sorted: needed when an entry is a pattern. */
  list?: (pattern: string) => Promise<string[]>,
): Promise<OutputDigests> {
  const out: OutputDigests = {};
  for (const f of outputs?.files ?? []) {
    if (f.required === false) continue;
    if (!isPathPattern(f.path)) {
      out[`file:${f.path}`] = digest(await read(f.path));
      continue;
    }
    if (!list) throw new Error(`the output pattern "${f.path}" needs a listing of the files`);
    const lines: string[] = [];
    for (const path of await list(f.path)) lines.push(`${path}\n${digest(await read(path))}\n`);
    out[`file:${f.path}`] = lines.length ? digest(lines.join("")) : null;
  }
  for (const v of outputs?.variables ?? []) {
    if (v.required === false) continue;
    const value = variables[v.name];
    out[`variable:${v.name}`] = digest(value === undefined ? undefined : JSON.stringify(value));
  }
  return out;
}

/** The outputs that did not change since the baseline: their paths and variable names. */
export function unchangedOutputs(before: OutputDigests, after: OutputDigests): string[] {
  return Object.keys(before)
    .filter((k) => before[k] === after[k])
    .map((k) => k.replace(/^\w+:/, ""));
}

/** The outputs absent now (no file, or an undefined variable): their paths and variable names. */
export function absentOutputs(now: OutputDigests): string[] {
  return Object.keys(now)
    .filter((k) => now[k] === null)
    .map((k) => k.replace(/^\w+:/, ""));
}

/** A baseline (a copy), or undefined when the visit declares no output to check. */
export function outputsBaseline(
  state: string,
  visit: number,
  entry: OutputDigests | undefined,
): OutputsBaseline | undefined {
  return entry && Object.keys(entry).length ? { state, visit, entry: { ...entry } } : undefined;
}
