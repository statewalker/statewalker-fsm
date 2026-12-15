// Where in the library's files a validation issue is: generic over the issue's `path`, so any rule,
// present or future, is placed the same way.
import type { BuildIssue, LibraryFiles } from "@statewalker/fsm-process.core";
import {
  CHART_FILE,
  MANIFEST_FILE,
  ownStrings,
  propertyOf,
  statesAlong,
  treeOf,
} from "./chart-tree.ts";

/** A span of a library file, as offsets in its text. */
export type IssueLocation = { file: string; start: number; end: number };

/** The names a message quotes (`"bus"`), in order. */
const quotedNames = (message: string) =>
  [...message.matchAll(/"([^"\n]+)"/g)].map((m) => m[1] as string);

/** The span of the first line of `text`. */
const firstLine = (file: string, text: string): IssueLocation => {
  const end = text.indexOf("\n");
  return { file, start: 0, end: end < 0 ? text.length : end };
};

/** The first quoted name of `message` found as a whole string of `text`, else its first line. */
function inFile(file: string, text: string, message: string): IssueLocation {
  for (const name of quotedNames(message)) {
    const at = text.indexOf(JSON.stringify(name));
    if (at >= 0) return { file, start: at + 1, end: at + 1 + JSON.stringify(name).length - 2 };
  }
  return firstLine(file, text);
}

/** An issue whose path is a state path: on that state in the chart. */
function inChart(file: string, text: string, issue: BuildIssue): IssueLocation | undefined {
  const states = statesAlong(treeOf(text), issue.path);
  const state = states[states.length - 1];
  if (!state) return undefined;
  // The deepest state found is the issue's only when the whole path was found; otherwise the
  // nearest ancestor holds it.
  const strings = ownStrings(state);
  for (const name of quotedNames(issue.message)) {
    const hit = strings.find((s) => s.value === name);
    if (hit) return { file, start: hit.offset + 1, end: hit.offset + hit.length - 1 };
  }
  const key = propertyOf(state, "key");
  if (key?.type === "string")
    return { file, start: key.offset + 1, end: key.offset + key.length - 1 };
  return { file, start: state.offset, end: state.offset + 1 };
}

/**
 * Where `issue` is in `files`. An issue's `path` is a library file (`<Name>/process.json`), a state
 * path from the chart's root (`["Travel", "Choose"]`), or the process alone (`["Travel"]`). An issue
 * no file holds is put on its process's manifest or chart, else on the library's first file, so no
 * issue is lost; undefined only for an empty library.
 */
export function locateIssue(issue: BuildIssue, files: LibraryFiles): IssueLocation | undefined {
  const [first] = issue.path;
  if (issue.path.length === 1 && first?.includes("/") && files[first] !== undefined)
    return inFile(first, files[first], issue.message);

  const process = issue.process ?? (first && !first.includes("/") ? first : undefined);
  if (process) {
    const chart = `${process}/${CHART_FILE}`;
    if (files[chart] !== undefined && first && !first.includes("/")) {
      const hit = inChart(chart, files[chart], issue);
      if (hit) return hit;
    }
    for (const file of [`${process}/${MANIFEST_FILE}`, chart])
      if (files[file] !== undefined) return inFile(file, files[file], issue.message);
  }
  const [any] = Object.keys(files).sort();
  return any === undefined ? undefined : firstLine(any, files[any] as string);
}
