// Declared file paths that are patterns (statewalker-fsm#428). An entry of `outputs.files` whose
// `path` holds `*` or `?` declares every file it matches: `issues/*.md`, `docs/adr/**`. This
// module owns the syntax and the matching; everything else asks it.
//
// - `*` matches any characters within one segment (never "/"); `?` matches one character.
// - `**`, alone as a segment, matches any number of segments (none included).
// - Every other character is literal, `[`, `]`, `{` and `}` included: a path that declared them
//   before patterns existed keeps its meaning.
// - A pattern follows the instance-path rule (P5) like any declared path.

import { instancePathProblem } from "./instance-paths.ts";
import type { FileSpec } from "./types.ts";

const WILDCARD = /[*?]/;

/** A path as the instance's files name it: no leading "/" or "./". */
const normalized = (path: string) => path.replace(/^\.?\/+/, "");

/** Whether a declared path is a pattern: it holds `*` or `?`. */
export function isPathPattern(path: string): boolean {
  return WILDCARD.test(path);
}

/** What is wrong with a declared path or pattern, worded to follow "it"; undefined when nothing. */
export function pathPatternProblem(path: string): string | undefined {
  const problem = instancePathProblem(path);
  if (problem) return problem;
  for (const segment of path.split("/")) {
    if (segment.includes("**") && segment !== "**") {
      return `has "**" inside the segment "${segment}": "**" stands alone between slashes`;
    }
  }
  return undefined;
}

const cache = new Map<string, RegExp>();

function regexOf(pattern: string): RegExp {
  let re = cache.get(pattern);
  if (re) return re;
  const segments = normalized(pattern).split("/");
  let source = "";
  segments.forEach((segment, i) => {
    const last = i === segments.length - 1;
    if (segment === "**") {
      // Any number of whole segments, each followed by "/"; the last one any path at all.
      source += last ? ".*" : "(?:[^/]+/)*";
      return;
    }
    for (const ch of segment) {
      if (ch === "*") source += "[^/]*";
      else if (ch === "?") source += "[^/]";
      else source += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
    if (!last) source += "/";
  });
  re = new RegExp(`^${source}$`);
  cache.set(pattern, re);
  return re;
}

/** Whether `path` is the declared `pattern`: equal to a plain path, matched by a pattern. */
export function matchesPathPattern(pattern: string, path: string): boolean {
  if (!isPathPattern(pattern)) return normalized(pattern) === normalized(path);
  return regexOf(pattern).test(normalized(path));
}

/** The literal folder a pattern lists from: its segments before the first wildcard ("" = root). */
export function patternFolder(pattern: string): string {
  const segments = normalized(pattern).split("/");
  const literal: string[] = [];
  for (const segment of segments.slice(0, -1)) {
    if (isPathPattern(segment)) break;
    literal.push(segment);
  }
  return literal.join("/");
}

/** The declared entry a path falls under, exactly or by a pattern; undefined when none. */
export function declaredFileOf<T extends Pick<FileSpec, "path">>(
  specs: readonly T[],
  path: string,
): T | undefined {
  return (
    specs.find((s) => !isPathPattern(s.path) && matchesPathPattern(s.path, path)) ??
    specs.find((s) => isPathPattern(s.path) && matchesPathPattern(s.path, path))
  );
}

/** What listing needs from a FilesApi (RunFiles and webrun-files' FilesApi both fit). */
export type ListableFiles = {
  exists(path: string): Promise<boolean>;
  list(
    path: string,
    options?: { recursive?: boolean },
  ): AsyncIterable<{ path: string; kind: "file" | "directory" }>;
};

/**
 * The files under `root` (an absolute folder of `files`) that `pattern` matches, as paths
 * relative to `root`, sorted. Lists only the pattern's literal folder.
 */
export async function listMatching(
  files: ListableFiles,
  root: string,
  pattern: string,
): Promise<string[]> {
  const base = root.replace(/\/+$/, "");
  const folder = patternFolder(pattern);
  const from = folder ? `${base}/${folder}` : base || "/";
  if (!(await files.exists(from))) return [];
  const prefix = `${base}/`;
  const found: string[] = [];
  for await (const entry of files.list(from, { recursive: true })) {
    if (entry.kind !== "file") continue;
    const p = entry.path.startsWith(prefix)
      ? entry.path.slice(prefix.length)
      : normalized(entry.path);
    if (matchesPathPattern(pattern, p)) found.push(p);
  }
  return found.sort();
}
