// The one rule of a path in an instance's files (statewalker/statewalker-fsm#305): relative to
// the instance's folder, with no leading "/", no "\", and no empty, "." or ".." segment. The
// runtime (`ctx.files`, a file display block, the engine API's `readFile`) refuses any other with
// `notAnInstancePath`, and the build's rule P5 flags the declared paths and the literal paths of
// process code that break it.

/** The rule, as an error names it. */
export const INSTANCE_PATH_RULE =
  "rule P5: a path in the instance's files is relative to its folder";

/**
 * What is wrong with `path` as a path in an instance's files, worded to follow "it" (`starts with
 * "/": write "draft.md"`); undefined when nothing is. Self-contained: generated into a Worker
 * Loader isolate (context-runtime.ts).
 */
export function instancePathProblem(path: string): string | undefined {
  if (!path) return "is empty";
  if (path.startsWith("/")) return `starts with "/": write "${path.replace(/^\/+/, "")}"`;
  if (path.includes("\\")) return 'has a "\\"';
  const segments = path.split("/");
  if (segments.includes("..")) return `has a ".." segment: it leaves the instance's folder`;
  if (segments.includes("")) return "has an empty segment";
  if (segments.includes(".")) return 'has a "." segment';
  return undefined;
}

/** A folder's path as `ctx.files.removeFolder` takes it: a trailing "/" is dropped first. */
export function instanceFolderPath(path: string): string {
  return path.replace(/\/+$/, "");
}

/** The error of a path that is not one in an instance's files: the path, its problem, the rule. */
export function notAnInstancePath(path: string): RangeError {
  const problem = instancePathProblem(path) ?? "is not one";
  return new RangeError(
    `${JSON.stringify(path)} is not a path inside the instance's files: it ${problem} (${INSTANCE_PATH_RULE})`,
  );
}
