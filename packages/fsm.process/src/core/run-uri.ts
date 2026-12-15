// Run URIs: `run:<instance path>/<file path>[?at=<stamp>]`, the only names surfaces, answers and
// display blocks hold of files. The file path is `data/…` (the instance's own files) or `inputs/…`
// (its uploaded inputs); `run:shared/…` names the run's shared data. Read at the latest run commit,
// or with `?at=` as the file was at that history entry. A run URI never names anything outside
// those folders of its run: no `..`, no absolute paths, no logs, snapshots or `.git`.

import {
  DATA,
  dataFile,
  INPUTS,
  INSTANCE_PATH,
  inputsFile,
  instanceFilePath,
  SHARED,
  sharedPath,
} from "./layout.ts";
import { STAMP } from "./stamps.ts";

/** A parsed run URI: its scope (an instance path, or `shared`) and the file path in it. */
export type RunUri = { scope: string; path: string; at?: string };

/** A file as surfaces, answers and display blocks hold it. `hash` is its SHA-256 (hex). */
export type FileReference = { uri: string; name: string; size: number; type: string; hash: string };

/**
 * A folder downloaded as one archive (#649): its run folder URI, the archive's file name, media
 * type and format. Its size and hash are not known before it is written.
 */
export type ArchiveReference = { uri: string; name: string; type: string; format: string };

/**
 * What a run URI's parser needs to know, as data (regular expressions by their source): the
 * parser is also generated into a Worker Loader isolate (context-runtime.ts).
 */
export type RunUriRules = {
  prefix: string;
  shared: string;
  areas: string[];
  stamp: string;
  instance: string;
};

export const RUN_URI_RULES: RunUriRules = {
  prefix: "run:",
  shared: SHARED,
  areas: [DATA, INPUTS],
  stamp: STAMP.source,
  instance: INSTANCE_PATH.source,
};

/** The run URI's parts; undefined when it is not a run URI that stays inside its run. */
export function parseRunUri(uri: string): RunUri | undefined {
  return parseRunUriWith(uri, RUN_URI_RULES);
}

/** The parser, self-contained: its rules are given to it (see context-runtime.ts). */
export function parseRunUriWith(uri: string, rules: RunUriRules): RunUri | undefined {
  if (typeof uri !== "string" || !uri.startsWith(rules.prefix) || uri.includes("#")) {
    return undefined;
  }
  const [body, query, ...more] = uri.slice(rules.prefix.length).split("?");
  if (more.length) return undefined;
  let at: string | undefined;
  if (query !== undefined) {
    const m = /^at=(.+)$/.exec(query);
    if (!m || !new RegExp(rules.stamp).test(m[1])) return undefined;
    at = m[1];
  }
  if (body.includes("\\")) return undefined;
  const raw = body.split("/");
  let segments: string[];
  try {
    segments = raw.map((s) => decodeURIComponent(s));
  } catch {
    return undefined;
  }
  if (!segments.every((s) => s !== "" && s !== "." && s !== ".." && !/[/\\\0]/.test(s))) {
    return undefined;
  }
  const [scope, ...rest] = segments;
  if (scope === rules.shared) {
    if (!rest.length) return undefined;
  } else if (
    !new RegExp(rules.instance).test(scope) ||
    rest.length < 2 ||
    !rules.areas.includes(rest[0])
  ) {
    return undefined;
  }
  return { scope, path: rest.join("/"), ...(at ? { at } : {}) };
}

/** A run URI from its parts, each segment encoded. */
export function formatRunUri(uri: RunUri): string {
  const path = uri.path.split("/").map(encodeURIComponent).join("/");
  return `${RUN_URI_RULES.prefix}${uri.scope}/${path}${uri.at ? `?at=${uri.at}` : ""}`;
}

/** Where a run URI's file is in the run repository (relative to the run folder). */
export function runUriPath(uri: RunUri): string {
  return uri.scope === SHARED ? sharedPath(uri.path) : instanceFilePath(uri.scope, uri.path);
}

/** The run URI of a file of an instance's own data. */
export const dataUri = (instance: string, path: string): RunUri => ({
  scope: instance,
  path: dataFile(path),
});

/** The run URI of an uploaded input of a request. */
export const inputsUri = (instance: string, request: string, name: string): RunUri => ({
  scope: instance,
  path: inputsFile(request, name),
});

/** A run URI's file name: its last segment. */
export const fileNameOf = (uri: RunUri) => uri.path.split("/").pop() as string;

/** The reference of the file a run URI names. */
export const fileReference = (
  uri: RunUri,
  file: { size: number; type: string; hash: string },
): FileReference => ({
  uri: formatRunUri(uri),
  name: fileNameOf(uri),
  size: file.size,
  type: file.type,
  hash: file.hash,
});

/**
 * A run folder URI's parts (a folder downloaded as one archive, statewalker-root#649): an
 * instance whole (`run:<instance>`: its `data/` and `inputs/`), a folder of its data or inputs
 * (`run:<instance>/data[/…]`, `run:<instance>/inputs[/…]`), or the run's shared data
 * (`run:shared[/…]`). `path` is `""` for an instance whole and for the shared data's top.
 */
export type RunFolderUri = { scope: string; path: string; at?: string };

/** The run folder URI's parts; undefined when it is not one that stays inside its run. */
export function parseRunFolderUri(uri: string): RunFolderUri | undefined {
  const rules = RUN_URI_RULES;
  if (typeof uri !== "string" || !uri.startsWith(rules.prefix)) return undefined;
  // The folder's URI with a file below it is a run URI: one parser, one set of rules.
  const [body, ...query] = uri.slice(rules.prefix.length).split("?");
  const area = body.includes("/") || body === rules.shared ? "" : `/${rules.areas[0]}`;
  const parsed = parseRunUri(
    `${rules.prefix}${body}${area}/-${query.map((q) => `?${q}`).join("")}`,
  );
  if (!parsed) return undefined;
  const path = area ? "" : parsed.path.split("/").slice(0, -1).join("/");
  return { scope: parsed.scope, path, ...(parsed.at ? { at: parsed.at } : {}) };
}

/** A run folder URI from its parts, each segment encoded. */
export function formatRunFolderUri(uri: RunFolderUri): string {
  const path = uri.path ? `/${uri.path.split("/").map(encodeURIComponent).join("/")}` : "";
  return `${RUN_URI_RULES.prefix}${uri.scope}${path}${uri.at ? `?at=${uri.at}` : ""}`;
}

/**
 * The folders of the run repository a run folder URI names (relative to the run folder): an
 * instance's `data/` and `inputs/` for the instance whole, else the one folder.
 */
export function runFolderPaths(uri: RunFolderUri): string[] {
  if (uri.scope === SHARED) return [uri.path ? sharedPath(uri.path) : SHARED];
  if (!uri.path) return RUN_URI_RULES.areas.map((area) => instanceFilePath(uri.scope, area));
  return [instanceFilePath(uri.scope, uri.path)];
}
